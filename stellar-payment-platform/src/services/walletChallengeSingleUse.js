'use strict';

/**
 * Single-use, time-limited store for wallet authentication challenges.
 *
 * The store is an injectable object with `put`, `consume` and `size`, so a
 * Redis-backed implementation can replace the in-memory default without
 * changing callers. `consume` removes the record before returning it, so a
 * challenge can be redeemed exactly once, even if verification then fails.
 */

const DEFAULT_TTL_MS = 5 * 60 * 1000;

function createChallengeStore({ ttlMs = DEFAULT_TTL_MS, now = Date.now } = {}) {
  const records = new Map();

  const sweep = () => {
    const t = now();
    for (const [id, rec] of records) {
      if (rec.expiresAt <= t) records.delete(id);
    }
  };

  return {
    ttlMs,
    put(id, data) {
      sweep();
      const expiresAt = now() + ttlMs;
      records.set(id, { ...data, expiresAt });
      return expiresAt;
    },
    /** Returns { status: 'ok'|'missing'|'expired', record? } and always deletes. */
    consume(id) {
      const rec = records.get(id);
      if (!rec) return { status: 'missing' };
      records.delete(id);
      if (rec.expiresAt <= now()) return { status: 'expired' };
      return { status: 'ok', record: rec };
    },
    size() {
      sweep();
      return records.size;
    },
  };
}

module.exports = { createChallengeStore, DEFAULT_TTL_MS };
