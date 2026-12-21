import { useOnlineStatus } from '../useOnlineStatus';
import './OfflineBanner.css';

/**
 * Banner shown while the browser is offline. When connectivity returns it
 * calls `onRecover` (e.g. to reload balances) and the banner disappears.
 *
 * @param {{ onRecover?: () => void }} props
 */
function OfflineBanner({ onRecover }) {
  const online = useOnlineStatus(onRecover);
  if (online) return null;
  return (
    <div className="offline-banner" role="status" aria-live="polite">
      You are offline. Payments are paused and data will refresh when you reconnect.
    </div>
  );
}

export default OfflineBanner;
