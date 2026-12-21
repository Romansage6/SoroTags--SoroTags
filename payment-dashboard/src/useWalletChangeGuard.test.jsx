import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useWalletChangeGuard } from './useWalletChangeGuard';

describe('useWalletChangeGuard', () => {
  it('runs immediately without a draft', async () => {
    const run = vi.fn();
    const { result } = renderHook(() => useWalletChangeGuard({ hasDraft: false }));
    await act(async () => { await result.current.request('connect', run); });
    expect(run).toHaveBeenCalledTimes(1);
    expect(result.current.pending).toBeNull();
  });

  it('holds the change with a draft until confirmed', async () => {
    const run = vi.fn();
    const { result } = renderHook(() => useWalletChangeGuard({ hasDraft: true }));
    await act(async () => { await result.current.request('disconnect', run); });
    expect(run).not.toHaveBeenCalled();
    expect(result.current.pending).toBe('disconnect');
    await act(async () => { await result.current.confirm(); });
    expect(run).toHaveBeenCalledTimes(1);
    expect(result.current.pending).toBeNull();
  });

  it('drops the change on cancel', async () => {
    const run = vi.fn();
    const { result } = renderHook(() => useWalletChangeGuard({ hasDraft: true }));
    await act(async () => { await result.current.request('connect', run); });
    act(() => result.current.cancel());
    expect(run).not.toHaveBeenCalled();
    expect(result.current.pending).toBeNull();
  });
});
