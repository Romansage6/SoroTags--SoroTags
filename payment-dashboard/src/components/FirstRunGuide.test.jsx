// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import FirstRunGuide from './FirstRunGuide';
import { FIRST_RUN_GUIDE_KEY } from '../hooks/useFirstRunGuide';

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('FirstRunGuide', () => {
  it('shows on first run and stays dismissed afterwards', () => {
    const { unmount } = render(<FirstRunGuide />);
    expect(screen.getByRole('region', { name: 'Getting started' })).toBeTruthy();
    fireEvent.click(screen.getByText('Got it'));
    expect(screen.queryByRole('region', { name: 'Getting started' })).toBeNull();
    expect(window.localStorage.getItem(FIRST_RUN_GUIDE_KEY)).toBe('1');
    unmount();
    render(<FirstRunGuide />);
    expect(screen.queryByRole('region', { name: 'Getting started' })).toBeNull();
  });

  it('still works when localStorage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    render(<FirstRunGuide />);
    fireEvent.click(screen.getByText('Got it'));
    expect(screen.queryByRole('region', { name: 'Getting started' })).toBeNull();
  });
});
