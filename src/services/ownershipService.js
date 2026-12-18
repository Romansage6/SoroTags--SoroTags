'use strict';

const { Horizon } = require('@stellar/stellar-sdk');
const { getRedisClient } = require('../config/redis');
const logger = require('../utils/logger');
const { verifyMultiSignerThreshold } = require('../../stellar-payment-platform/src/multisigner-verifier');

const SIGNER_CACHE_TTL_MS = parseInt(process.env.SIGNER_CACHE_TTL_MS, 10) || 60000;
const SIGNER_CACHE_PREFIX = 'signers:';

const server = new Horizon.Server(
  process.env.HORIZON_URL || 'https://horizon.stellar.org'
);

function signerCacheKey(address) {
  return `${SIGNER_CACHE_PREFIX}${address}`;
}

async function readSignerCache(address) {
  try {
    const redis = getRedisClient();
    if (!redis) return null;
    const cached = await redis.get(signerCacheKey(address));
    if (!cached) return null;
    return JSON.parse(cached);
  } catch (err) {
    logger.warn('Signer cache read failed, falling through to Horizon', {
      address,
      error: err.message,
    });
    return null;
  }
}

async function writeSignerCache(address, signers) {
  try {
    const redis = getRedisClient();
    if (!redis) return;
    await redis.set(
      signerCacheKey(address),
      JSON.stringify(signers),
      'PX',
      SIGNER_CACHE_TTL_MS
    );
  } catch (err) {
    logger.warn('Signer cache write failed', { address, error: err.message });
  }
}

async function fetchSignersFromHorizon(address) {
  const account = await server.loadAccount(address);
  return account.signers.map((signer) => ({
    key: signer.key,
    weight: signer.weight,
    type: signer.type,
  }));
}

async function getAccountSigners(address) {
  const cached = await readSignerCache(address);
  if (cached) return cached;

  const signers = await fetchSignersFromHorizon(address);
  await writeSignerCache(address, signers);
  return signers;
}

/**
 * Verifies ownership of a Stellar account, supporting both single-signer
 * and multi-sig accounts.
 *
 * @param {string} address - The Stellar account address
 * @param {string|string[]} signerKey - Single signer key or array of signer keys
 * @param {Object} options - Verification options
 * @param {string} options.operationType - Operation type for threshold ('payment', 'management', 'high')
 * @returns {Promise<boolean>} True if ownership is verified
 */
async function verifyOwnership(address, signerKey, options = {}) {
  const signers = await getAccountSigners(address);
  
  // Detect multi-sig accounts (more than one signer)
  const isMultiSig = signers.length > 1;
  
  if (isMultiSig) {
    // Delegate to multisigner-verifier.js for multi-sig accounts
    const signerKeys = Array.isArray(signerKey) ? signerKey : [signerKey];
    const operationType = options.operationType || 'management';
    
    try {
      const result = await verifyMultiSignerThreshold(address, signerKeys, {
        operationType,
      });
      return result.success;
    } catch (err) {
      logger.error('Multi-sig verification failed', {
        address,
        signerKeys,
        error: err.message,
      });
      return false;
    }
  }
  
  // Fall back to single-signer verification for standard accounts
  const signerKeyStr = Array.isArray(signerKey) ? signerKey[0] : signerKey;
  return signers.some((signer) => signer.key === signerKeyStr && signer.weight > 0);
}

module.exports = {
  getAccountSigners,
  verifyOwnership,
  SIGNER_CACHE_TTL_MS,
};
