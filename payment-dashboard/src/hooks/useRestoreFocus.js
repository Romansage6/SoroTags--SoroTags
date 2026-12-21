const FALLBACK_SELECTOR = '[data-focus-return], main, [role="main"]';

/**
 * Returns keyboard focus after a dialog closes. Prefers the element that
 * opened the dialog; if it is gone (re-rendered or removed) falls back to a
 * `[data-focus-return]` element or the main landmark, made focusable if needed.
 *
 * @param {Element | null} opener
 * @returns {boolean} whether something received focus
 */
export function restoreFocus(opener) {
  if (opener instanceof HTMLElement && opener.isConnected) {
    opener.focus();
    return true;
  }
  const fallback = document.querySelector(FALLBACK_SELECTOR);
  if (fallback instanceof HTMLElement) {
    if (!fallback.hasAttribute('tabindex')) fallback.setAttribute('tabindex', '-1');
    fallback.focus();
    return true;
  }
  return false;
}
