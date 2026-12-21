'use strict';

describe('Bounded LRU federation cache (#144)', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    jest.resetModules();
  });

  test('evicts the least-recently-used item when inserting max + 1 items', () => {
    const { createFederationLRUCache } = require('../src/cache/federationCache');
    const lru = createFederationLRUCache({ max: 3, stdTTL: 300 });

    lru.set('k1', 'v1');
    lru.set('k2', 'v2');
    lru.set('k3', 'v3');
    // Touch k1 so k2 becomes the oldest (LRU) entry
    expect(lru.get('k1')).toBe('v1');

    lru.set('k4', 'v4');

    expect(lru.size).toBe(3);
    expect(lru.get('k2')).toBeUndefined();
    expect(lru.get('k1')).toBe('v1');
    expect(lru.get('k3')).toBe('v3');
    expect(lru.get('k4')).toBe('v4');
  });

  test('respects FEDERATION_CACHE_MAX=100 env var on module initialization', async () => {
    process.env.FEDERATION_CACHE_MAX = '100';
    const { cache, federationNameKey, federationLookupCached } = require('../src/cache');

    expect(cache.max).toBe(100);

    for (let i = 0; i < 150; i += 1) {
      await federationLookupCached(federationNameKey(`user${i}`), async () => ({
        account_id: `G${i}`,
      }));
    }

    expect(cache.size).toBe(100);
    // Earliest 50 keys were evicted; latest 100 remain cached
    expect(cache.get(federationNameKey('user0'))).toBeUndefined();
    expect(cache.get(federationNameKey('user49'))).toBeUndefined();
    expect(cache.get(federationNameKey('user50'))).toEqual({ account_id: 'G50' });
    expect(cache.get(federationNameKey('user149'))).toEqual({ account_id: 'G149' });
  });

  test('retains TTL eviction alongside LRU size bounding', () => {
    const { createFederationLRUCache } = require('../src/cache/federationCache');
    const lru = createFederationLRUCache({ max: 10, stdTTL: 60 });

    const baseNow = 1_700_000_000_000;
    const nowSpy = jest.spyOn(Date, 'now').mockReturnValue(baseNow);
    try {
      lru.set('alice', { address: 'GALICE' }, 30);
      expect(lru.get('alice')).toEqual({ address: 'GALICE' });

      nowSpy.mockReturnValue(baseNow + 30_001);
      expect(lru.get('alice')).toBeUndefined();
      expect(lru.size).toBe(0);
    } finally {
      nowSpy.mockRestore();
    }
  });

  test('stays strictly bounded under a 10,000+ entry stress test', () => {
    process.env.FEDERATION_CACHE_MAX = '500';
    const { createFederationLRUCache } = require('../src/cache/federationCache');
    const lru = createFederationLRUCache();

    expect(lru.max).toBe(500);

    for (let i = 0; i < 10_000; i += 1) {
      lru.set(`federation:name:user_${i}`, { account_id: `GADDR_${i}` });
      expect(lru.size).toBeLessThanOrEqual(500);
    }

    expect(lru.size).toBe(500);
    expect(lru.get('federation:name:user_0')).toBeUndefined();
    expect(lru.get('federation:name:user_9999')).toEqual({
      account_id: 'GADDR_9999',
    });
  });
});
