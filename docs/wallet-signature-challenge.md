# Wallet signature challenge

- `POST /api/v1/auth/wallet/challenge` with `{ "address": "G..." }` returns `{ nonce, message, expiresAt }`.
- Sign `message` (UTF-8) with the wallet key, then `POST /api/v1/auth/wallet/verify` with `{ address, nonce, signature }` (base64 ed25519). On success the response is `{ ok: true, verified: true, token? }`; the token is present when JWT keys are configured.
- Challenges are single-use and expire after 5 minutes. Any verify attempt consumes the nonce, so a failed signature requires a new challenge. The default store is in memory (single instance); inject a shared store for multi-instance deployments.
