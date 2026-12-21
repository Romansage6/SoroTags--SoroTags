import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import LocaleSelect from '../components/LocaleSelect';
import {
  LOCALE_STORAGE_KEY,
  formatAmount,
  formatAmountText,
  formatDate,
  localeStore,
  normalizeLocale,
} from './localeFormat';

afterEach(() => {
  cleanup();
  localeStore.set('en-US');
});

describe('localeFormat', () => {
  it('uses locale separators for amounts', () => {
    expect(formatAmount('1234.5', 'en-US')).toBe('1,234.5');
    expect(formatAmount('1234.5', 'de-DE')).toBe('1.234,5');
  });

  it('localizes only the leading number of amount text', () => {
    expect(formatAmountText('1234.5 XLM', 'de-DE')).toBe('1.234,5 XLM');
    expect(formatAmountText('-', 'de-DE')).toBe('-');
  });

  it('returns invalid input unchanged', () => {
    expect(formatAmount('abc')).toBe('abc');
    expect(formatAmount('')).toBe('');
    expect(formatDate('nope')).toBe('Unavailable');
  });

  it('formats dates per locale', () => {
    expect(formatDate('2024-03-05T12:00:00Z', 'en-US')).toContain('Mar');
    expect(formatDate('2024-03-05T12:00:00Z', 'de-DE')).toContain('Mär');
  });

  it('falls back on invalid locale', () => {
    expect(normalizeLocale('not a locale!!')).toBe('en-US');
    expect(normalizeLocale(null)).toBe('en-US');
  });

  it('persists the selection', () => {
    render(<LocaleSelect />);
    fireEvent.change(screen.getByLabelText(/format/i), { target: { value: 'de-DE' } });
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('de-DE');
  });
});
