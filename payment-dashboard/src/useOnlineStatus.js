import { useEffect, useRef, useState } from 'react';

const readOnline = () =>
  typeof navigator === 'undefined' || navigator.onLine !== false;

/**
 * Tracks browser connectivity. `onRecover` runs once each time the browser
 * goes from offline back to online.
 *
 * @param {() => void} [onRecover]
 * @returns {boolean} true while online
 */
export function useOnlineStatus(onRecover) {
  const [online, setOnline] = useState(readOnline);
  const recoverRef = useRef(onRecover);
  recoverRef.current = onRecover;

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      if (typeof recoverRef.current === 'function') recoverRef.current();
    };
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return online;
}

export default useOnlineStatus;
