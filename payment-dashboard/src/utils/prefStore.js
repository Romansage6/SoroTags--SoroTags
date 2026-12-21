import { useSyncExternalStore } from 'react';

/**
 * Tiny localStorage-backed preference store usable from React.
 * Storage access is guarded so private mode or blocked storage never throws.
 *
 * @param {string} key
 * @param {(raw: string | null) => string} normalize Maps a raw stored value to a valid value.
 */
export function createPrefStore(key, normalize) {
  const listeners = new Set();
  let value = normalize(read());

  function read() {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  return {
    get: () => value,
    set(next) {
      value = normalize(next);
      try {
        window.localStorage.setItem(key, value);
      } catch {
        /* keep the in-memory value */
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    useValue() {
      return useSyncExternalStore(this.subscribe, this.get);
    },
  };
}
