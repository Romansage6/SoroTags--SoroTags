import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import OfflineBanner from './OfflineBanner';

const setOnLine = (value) =>
  Object.defineProperty(window.navigator, 'onLine', { value, configurable: true });

describe('OfflineBanner', () => {
  afterEach(() => setOnLine(true));

  it('renders nothing while online', () => {
    setOnLine(true);
    render(<OfflineBanner />);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows when the browser goes offline', () => {
    setOnLine(true);
    render(<OfflineBanner />);
    act(() => {
      setOnLine(false);
      window.dispatchEvent(new Event('offline'));
    });
    expect(screen.getByRole('status').textContent).toMatch(/offline/i);
  });

  it('hides and calls onRecover once when connectivity returns', () => {
    setOnLine(false);
    const onRecover = vi.fn();
    render(<OfflineBanner onRecover={onRecover} />);
    expect(screen.getByRole('status')).toBeTruthy();
    act(() => {
      setOnLine(true);
      window.dispatchEvent(new Event('online'));
    });
    expect(screen.queryByRole('status')).toBeNull();
    expect(onRecover).toHaveBeenCalledTimes(1);
  });
});
