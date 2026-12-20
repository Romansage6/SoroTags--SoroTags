'use strict';

const DEFAULT_FEDERATION_CACHE_MAX = 10000;
const DEFAULT_FEDERATION_TTL_SECONDS = 300; // 5 minutes
const DEFAULT_STD_TTL_SECONDS = 600; // 10 minutes

function resolveFederationCacheMax(rawValue = process.env.FEDERATION_CACHE_MAX) {
  if (rawValue === undefined || rawValue === null || String(rawValue).trim() === '') {
    return DEFAULT_FEDERATION_CACHE_MAX;
  }
  const parsed = Number.parseInt(String(rawValue), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_FEDERATION_CACHE_MAX;
  }
  return parsed;
}

/**
 * Bounded O(1) LRU cache with per-entry TTL eviction.
 * API-compatible with NodeCache methods used across the platform
 * (`get`, `set`, `del`, `has`, `getTtl`, `keys`, `flushAll`).
 */
class BoundedLRUCache {
  constructor({
    max = resolveFederationCacheMax(),
    stdTTL = DEFAULT_STD_TTL_SECONDS,
  } = {}) {
    this.max = Math.max(1, Math.floor(max));
    this.stdTTL = stdTTL;
    this._store = new Map();
  }

  get size() {
    return this._store.size;
  }

  _isExpired(entry, nowMs = Date.now()) {
    return entry.expiresAt !== 0 && nowMs >= entry.expiresAt;
  }

  _evictExpired(nowMs = Date.now()) {
    for (const [key, entry] of this._store.entries()) {
      if (this._isExpired(entry, nowMs)) {
        this._store.delete(key);
      }
    }
  }

  get(key) {
    const entry = this._store.get(key);
    if (!entry) return undefined;

    if (this._isExpired(entry)) {
      this._store.delete(key);
      return undefined;
    }

    // Refresh recency (move to MRU tail)
    this._store.delete(key);
    this._store.set(key, entry);
    return entry.value;
  }

  set(key, value, ttlSeconds = this.stdTTL) {
    const nowMs = Date.now();
    const effectiveTtl =
      typeof ttlSeconds === 'number' && Number.isFinite(ttlSeconds)
        ? ttlSeconds
        : this.stdTTL;
    const expiresAt = effectiveTtl > 0 ? nowMs + effectiveTtl * 1000 : 0;

    if (this._store.has(key)) {
      this._store.delete(key);
    }

    this._store.set(key, { value, expiresAt });

    // Evict least-recently-used entries if over capacity
    while (this._store.size > this.max) {
      const oldestKey = this._store.keys().next().value;
      if (oldestKey === undefined) break;
      this._store.delete(oldestKey);
    }

    return true;
  }

  del(keys) {
    if (Array.isArray(keys)) {
      let removed = 0;
      for (const k of keys) {
        if (this._store.delete(k)) removed += 1;
      }
      return removed;
    }
    return this._store.delete(keys) ? 1 : 0;
  }

  has(key) {
    const entry = this._store.get(key);
    if (!entry) return false;
    if (this._isExpired(entry)) {
      this._store.delete(key);
      return false;
    }
    return true;
  }

  getTtl(key) {
    const entry = this._store.get(key);
    if (!entry) return undefined;
    if (this._isExpired(entry)) {
      this._store.delete(key);
      return undefined;
    }
    return entry.expiresAt;
  }

  keys() {
    this._evictExpired();
    return Array.from(this._store.keys());
  }

  flushAll() {
    this._store.clear();
  }
}

function createFederationLRUCache(options = {}) {
  return new BoundedLRUCache({
    max: options.max ?? resolveFederationCacheMax(),
    stdTTL: options.stdTTL ?? DEFAULT_FEDERATION_TTL_SECONDS,
  });
}

const FEDERATION_CACHE_MAX = resolveFederationCacheMax();
const federationCache = createFederationLRUCache({
  max: FEDERATION_CACHE_MAX,
  stdTTL: DEFAULT_FEDERATION_TTL_SECONDS,
});

module.exports = {
  DEFAULT_FEDERATION_CACHE_MAX,
  DEFAULT_FEDERATION_TTL_SECONDS,
  FEDERATION_CACHE_MAX,
  resolveFederationCacheMax,
  BoundedLRUCache,
  createFederationLRUCache,
  federationCache,
};
