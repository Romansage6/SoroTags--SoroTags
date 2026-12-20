'use strict';

const crypto = require('crypto');
const { Keypair, StrKey } = require('@stellar/stellar-sdk');
const { ApiError } = require('../errors');
const { signToken } = require('../utils/jwt');

const DEFAULT_CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const CHALLENGE_KEY_PREFIX = 'wallet_auth_challenge:';

function createChallengeStore(redisClient) {
  const memory = new Map();

  return {
    async set(nonce, record, ttlMs) {
      const key = `${CHALLENGE_KEY_PREFIX}${nonce}`;
      const ttlSeconds = Math.max(1, Math.ceil(ttlMs / 1000));
      if (redisClient && redisClient.isReady) {
        await redisClient.set(key, JSON.stringify(record), { EX: ttlSeconds });
        return;
      }
      memory.set(key, record);
    },

    async get(nonce) {
      const key = `${CHALLENGE_KEY_PREFIX}${nonce}`;
      if (redisClient && redisClient.isReady) {
        const raw = await redisClient.get(key);
        return raw ? JSON.parse(raw) : null;
      }
      return memory.get(key) || null;
    },

    async del(nonce) {
      const key = `${CHALLENGE_KEY_PREFIX}${nonce}`;
      if (redisClient && redisClient.isReady) {
        await redisClient.del(key);
        return;
      }
      memory.delete(key);
    },
  };
}

function buildWalletChallengeMessage({ domain, address, nonce, issuedAt }) {
  return `sorotags-auth:domain=${domain}:address=${address}:nonce=${nonce}:issued_at=${issuedAt}`;
}

async function issueWalletChallenge({
  address,
  domain = process.env.DOMAIN || 'localhost',
  store,
  ttlMs = DEFAULT_CHALLENGE_TTL_MS,
  now = new Date(),
}) {
  if (!address || !StrKey.isValidEd25519PublicKey(address)) {
    throw new ApiError('INVALID_INPUT', 'Invalid Stellar public key');
  }

  const nonce = crypto.randomBytes(32).toString('hex');
  const issuedAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + ttlMs).toISOString();
  const message = buildWalletChallengeMessage({ domain, address, nonce, issuedAt });

  const record = {
    nonce,
    address,
    domain,
    message,
    issuedAt,
    expiresAt,
  };

  await store.set(nonce, record, ttlMs);
  return record;
}

async function verifyWalletChallenge({
  address,
  nonce,
  signature,
  store,
  now = new Date(),
  signTokenFn = signToken,
}) {
  if (!address || !StrKey.isValidEd25519PublicKey(address)) {
    throw new ApiError('INVALID_INPUT', 'Invalid Stellar public key');
  }
  if (!nonce || typeof nonce !== 'string') {
    throw new ApiError('INVALID_INPUT', 'Challenge nonce is required');
  }
  if (!signature || typeof signature !== 'string') {
    throw new ApiError('INVALID_INPUT', 'Wallet signature is required');
  }

  const record = await store.get(nonce);
  if (!record) {
    throw new ApiError('NOT_FOUND', 'Authentication challenge not found or expired');
  }

  if (record.address !== address) {
    throw new ApiError('UNAUTHENTICATED', 'Challenge does not belong to the supplied wallet address');
  }

  if (Date.parse(record.expiresAt) <= now.getTime()) {
    await store.del(nonce);
    throw new ApiError('UNAUTHENTICATED', 'Authentication challenge has expired');
  }

  let verified = false;
  try {
    const keypair = Keypair.fromPublicKey(address);
    const sigBytes = Buffer.from(signature, 'base64');
    verified = keypair.verify(Buffer.from(record.message, 'utf8'), sigBytes);
  } catch {
    verified = false;
  }

  if (!verified) {
    throw new ApiError('UNAUTHENTICATED', 'Invalid wallet signature for authentication challenge');
  }

  await store.del(nonce);

  let token = null;
  try {
    token = signTokenFn({ sub: address, address, authMethod: 'wallet' });
  } catch {
    // JWT signing keys may not be configured in minimal environments
  }

  return {
    authenticated: true,
    address,
    ...(token ? { token } : {}),
  };
}

module.exports = {
  DEFAULT_CHALLENGE_TTL_MS,
  createChallengeStore,
  buildWalletChallengeMessage,
  issueWalletChallenge,
  verifyWalletChallenge,
};
