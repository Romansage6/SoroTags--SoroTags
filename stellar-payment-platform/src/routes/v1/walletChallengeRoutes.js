'use strict';

const express = require('express');
const { requireJson } = require('../../middleware/requireJson');
const { asyncHandler } = require('../../middleware/asyncHandler');
const { signToken } = require('../../utils/jwt');
const { createWalletSignatureChallenge } = require('../../services/walletSignatureChallenge');

module.exports = (service = createWalletSignatureChallenge()) => {
  const router = express.Router();

  // POST /auth/wallet/challenge  { address } -> { nonce, message, expiresAt }
  router.post('/auth/wallet/challenge', requireJson, asyncHandler(async (req, res) => {
    res.json({ ok: true, ...service.issue(req.body && req.body.address) });
  }));

  // POST /auth/wallet/verify  { address, nonce, signature(base64) } -> { verified, token? }
  router.post('/auth/wallet/verify', requireJson, asyncHandler(async (req, res) => {
    const { address, nonce, signature } = req.body || {};
    const result = service.verify({ address, nonce, signature });
    let token = null;
    try {
      token = signToken({ sub: result.address, wallet: result.address });
    } catch {
      // JWT keys not configured; return the verification result only.
    }
    res.json({ ok: true, verified: true, ...(token && { token }) });
  }));

  return router;
};
