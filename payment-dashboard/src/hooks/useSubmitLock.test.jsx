// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useSubmitLock } from './useSubmitLock';

describe('useSubmitLock', () => {
  it('ignores a second call while the first is in flight', async () => {
    const { result } = renderHook(() => useSubmitLock());
    let release;
    const fn = vi.fn(() => new Promise((r) => { release = r; }));
    const first = result.current.run(fn);
    await result.current.run(fn);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(result.current.isLocked()).toBe(true);
    release('ok');
    await first;
    expect(result.current.isLocked()).toBe(false);
  });

  it('releases the lock after a failure so the user can retry', async () => {
    const { result } = renderHook(() => useSubmitLock());
    await expect(result.current.run(() => Promise.reject(new Error('x')))).rejects.toThrow('x');
    const fn = vi.fn().mockResolvedValue(1);
    await result.current.run(fn);
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
