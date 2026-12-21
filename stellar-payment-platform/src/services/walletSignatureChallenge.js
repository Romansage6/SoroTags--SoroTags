'use strict';

const crypto = require('crypto');
const { ApiError } = require('../errors');
const { createChallengeStore } = require('./walletChallengeSingleUse');

const defaultVerifier = (address, message, signatureB64) => {
  // Loaded lazily so the SDK is only required when a real signature is checked.
  const { Keypair } = require('@stellar/stellar-sdk');
  return Keypair.fromPublicKey(address).verify(
    Buffer.from(message, 'utf8'),
    Buffer.from(signatureB64, 'base64'),
  );
};

/**
 * Wallet-signature challenge flow: issue a nonce for an address, then accept
 * a signature over the challenge message. Challenges are single-use (see
 * walletChallengeSingleUse.js).
 */
function createWalletSignatureChallenge({
  store = createChallengeStore(),
  verifier = defaultVerifier,
  isValidAddress = (a) => typeof a === 'string' && /^G[A-Z2-7]{55}$/.test(a),
} = {}) {
  const messageFor = (address, nonce) =>
    `SoroTags wallet login\nAddress: ${address}\nNonce: ${nonce}`;

  return {
    issue(address) {
      if (!isValidAddress(address)) {
        throw new ApiError('INVALID_INPUT', 'Invalid wallet address');
      }
      const nonce = crypto.randomBytes(24).toString('hex');
      const expiresAt = store.put(nonce, { address });
      return { nonce, message: messageFor(address, nonce), expiresAt };
    },

    verify({ address, nonce, signature }) {
      if (!isValidAddress(address) || typeof nonce !== 'string' || typeof signature !== 'string') {
        throw new ApiError('INVALID_INPUT', 'address, nonce and signature are required');
      }
      const res = store.consume(nonce);
      if (res.status === 'missing') {
        throw new ApiError('INVALID_INPUT', 'Challenge not found or already used');
      }
      if (res.status === 'expired') {
        throw new ApiError('INVALID_INPUT', 'Challenge expired');
      }
      if (res.record.address !== address) {
        throw new ApiError('INVALID_INPUT', 'Challenge was issued for a different address');
      }
      let ok = false;
      try {
        ok = verifier(address, messageFor(address, nonce), signature);
      } catch {
        ok = false;
      }
      if (!ok) throw new ApiError('INVALID_INPUT', 'Invalid signature');
      return { address, verified: true };
    },
  };
}

module.exports = { createWalletSignatureChallenge };
