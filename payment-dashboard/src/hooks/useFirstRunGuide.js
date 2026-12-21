import { useCallback, useState } from 'react';

export const FIRST_RUN_GUIDE_KEY = 'sorotags.firstRunGuide.dismissed';

function readDismissed() {
  try {
    return window.localStorage.getItem(FIRST_RUN_GUIDE_KEY) === '1';
  } catch {
    return false;
  }
}

export function useFirstRunGuide() {
  const [visible, setVisible] = useState(() => !readDismissed());
  const dismiss = useCallback(() => {
    setVisible(false);
    try {
      window.localStorage.setItem(FIRST_RUN_GUIDE_KEY, '1');
    } catch {
      /* storage unavailable: guide reappears next visit */
    }
  }, []);
  return { visible, dismiss };
}
