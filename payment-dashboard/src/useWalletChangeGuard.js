import { useCallback, useState } from 'react';

/**
 * Guards wallet connect/disconnect while a payment draft is active. With a
 * draft, the change is held in `pending` until `confirm()` runs it or
 * `cancel()` drops it; without a draft it runs immediately.
 *
 * @param {{ hasDraft: boolean }} options
 * @returns {{ pending: ('connect'|'disconnect'|null), request: (kind: string, run: () => any) => Promise<any>, confirm: () => Promise<any>, cancel: () => void }}
 */
export function useWalletChangeGuard({ hasDraft }) {
  const [held, setHeld] = useState(null);

  const request = useCallback(
    async (kind, run) => {
      if (!hasDraft) return run();
      setHeld({ kind, run });
      return undefined;
    },
    [hasDraft],
  );

  const confirm = useCallback(async () => {
    if (!held) return undefined;
    setHeld(null);
    return held.run();
  }, [held]);

  const cancel = useCallback(() => setHeld(null), []);

  return { pending: held ? held.kind : null, request, confirm, cancel };
}

export default useWalletChangeGuard;
