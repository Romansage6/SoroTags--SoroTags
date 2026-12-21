import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import TimezoneSelect from '../components/TimezoneSelect';
import {
  TIMEZONE_STORAGE_KEY,
  formatTimestamp,
  isValidTimeZone,
  normalizeTimeZone,
  timezoneStore,
} from './timezoneFormat';

afterEach(() => {
  cleanup();
  timezoneStore.set('local');
});

describe('timezoneFormat', () => {
  it('formats the same instant differently per zone', () => {
    const iso = '2024-01-01T00:30:00Z';
    expect(formatTimestamp(iso, 'UTC', 'en-US')).toContain('12:30:00');
    expect(formatTimestamp(iso, 'Asia/Tokyo', 'en-US')).toContain('9:30:00');
  });

  it('handles invalid dates and zones', () => {
    expect(formatTimestamp('nope', 'UTC')).toBe('Unavailable');
    expect(isValidTimeZone('Not/AZone')).toBe(false);
    expect(normalizeTimeZone('Not/AZone')).toBe('local');
    expect(normalizeTimeZone(null)).toBe('local');
    expect(normalizeTimeZone('UTC')).toBe('UTC');
  });

  it('persists the selection', () => {
    render(<TimezoneSelect />);
    fireEvent.change(screen.getByLabelText(/time zone/i), { target: { value: 'UTC' } });
    expect(window.localStorage.getItem(TIMEZONE_STORAGE_KEY)).toBe('UTC');
    expect(timezoneStore.get()).toBe('UTC');
  });
});
