import { useCallback, useRef } from 'react';

/**
 * Synchronous in-flight lock. State flags update asynchronously, so a fast
 * double click can fire two submits before `isProcessing` renders; a ref
 * closes that window.
 * @returns {{ run: (fn: () => any) => Promise<any>, isLocked: () => boolean }}
 */
export function useSubmitLock() {
  const lockedRef = useRef(false);
  const run = useCallback(async (fn) => {
    if (lockedRef.current) return undefined;
    lockedRef.current = true;
    try {
      return await fn();
    } finally {
      lockedRef.current = false;
    }
  }, []);
  const isLocked = useCallback(() => lockedRef.current, []);
  return { run, isLocked };
}
