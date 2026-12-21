'use strict';

const { createChallengeStore } = require('../src/services/walletChallengeSingleUse');

describe('wallet challenge single-use store', () => {
  let t;
  const now = () => t;
  beforeEach(() => { t = 1000; });

  it('returns a stored challenge once', () => {
    const store = createChallengeStore({ ttlMs: 100, now });
    store.put('a', { address: 'G1' });
    expect(store.consume('a')).toMatchObject({ status: 'ok', record: { address: 'G1' } });
    expect(store.consume('a')).toEqual({ status: 'missing' });
  });

  it('reports unknown ids as missing', () => {
    expect(createChallengeStore({ now }).consume('nope')).toEqual({ status: 'missing' });
  });

  it('expires at the ttl boundary and still deletes the record', () => {
    const store = createChallengeStore({ ttlMs: 100, now });
    store.put('a', {});
    t = 1099;
    const fresh = createChallengeStore({ ttlMs: 100, now });
    fresh.put('b', {});
    t = 1199;
    expect(fresh.consume('b')).toEqual({ status: 'expired' });
    expect(fresh.consume('b')).toEqual({ status: 'missing' });
    t = 1100;
    expect(store.consume('a')).toEqual({ status: 'expired' });
  });

  it('sweeps expired records on put', () => {
    const store = createChallengeStore({ ttlMs: 10, now });
    store.put('a', {});
    t = 2000;
    store.put('b', {});
    expect(store.size()).toBe(1);
  });
});
