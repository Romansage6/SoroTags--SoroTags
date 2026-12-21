'use strict';

jest.mock('@stellar/stellar-sdk', () => ({}));

const { createWalletSignatureChallenge } = require('../src/services/walletSignatureChallenge');
const { createChallengeStore } = require('../src/services/walletChallengeSingleUse');

const ADDR = 'G' + 'A'.repeat(55);
const OTHER = 'G' + 'B'.repeat(55);

const make = (verifier = () => true, now) =>
  createWalletSignatureChallenge({ store: createChallengeStore({ ttlMs: 100, now }), verifier });

describe('wallet signature challenge', () => {
  it('issues a challenge and verifies a valid signature', () => {
    const svc = make();
    const { nonce, message } = svc.issue(ADDR);
    expect(message).toContain(nonce);
    expect(svc.verify({ address: ADDR, nonce, signature: 'sig' })).toEqual({ address: ADDR, verified: true });
  });

  it('rejects an invalid address on issue', () => {
    expect(() => make().issue('bad')).toThrow('Invalid wallet address');
  });

  it('rejects a bad signature and burns the challenge', () => {
    const svc = make(() => false);
    const { nonce } = svc.issue(ADDR);
    expect(() => svc.verify({ address: ADDR, nonce, signature: 'x' })).toThrow('Invalid signature');
    expect(() => svc.verify({ address: ADDR, nonce, signature: 'x' })).toThrow('not found or already used');
  });

  it('treats a throwing verifier as an invalid signature', () => {
    const svc = make(() => { throw new Error('boom'); });
    const { nonce } = svc.issue(ADDR);
    expect(() => svc.verify({ address: ADDR, nonce, signature: 'x' })).toThrow('Invalid signature');
  });

  it('rejects replay of a used challenge', () => {
    const svc = make();
    const { nonce } = svc.issue(ADDR);
    svc.verify({ address: ADDR, nonce, signature: 's' });
    expect(() => svc.verify({ address: ADDR, nonce, signature: 's' })).toThrow('already used');
  });

  it('rejects an address mismatch', () => {
    const svc = make();
    const { nonce } = svc.issue(ADDR);
    expect(() => svc.verify({ address: OTHER, nonce, signature: 's' })).toThrow('different address');
  });

  it('rejects an expired challenge', () => {
    let t = 0;
    const svc = make(() => true, () => t);
    const { nonce } = svc.issue(ADDR);
    t = 100;
    expect(() => svc.verify({ address: ADDR, nonce, signature: 's' })).toThrow('expired');
  });

  it('requires all fields', () => {
    expect(() => make().verify({ address: ADDR })).toThrow('required');
  });
});
