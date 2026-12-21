import { afterEach, describe, expect, it } from 'vitest';
import { restoreFocus } from './useRestoreFocus';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('restoreFocus', () => {
  it('focuses the opener when still connected', () => {
    document.body.innerHTML = '<main></main><button id="b">open</button>';
    const button = document.getElementById('b');
    expect(restoreFocus(button)).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  it('falls back to main when the opener was removed', () => {
    document.body.innerHTML = '<main id="m"></main><button id="b">open</button>';
    const button = document.getElementById('b');
    button.remove();
    expect(restoreFocus(button)).toBe(true);
    expect(document.activeElement).toBe(document.getElementById('m'));
  });

  it('returns false when there is no target', () => {
    expect(restoreFocus(null)).toBe(false);
  });
});
