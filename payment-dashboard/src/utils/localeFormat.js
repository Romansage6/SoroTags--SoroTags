import { createPrefStore } from './prefStore';

export const LOCALE_STORAGE_KEY = 'stellar-tags:locale';
export const DEFAULT_LOCALE = 'en-US';

export const LOCALE_OPTIONS = [
  { value: 'en-US', label: 'English (US)' },
  { value: 'en-GB', label: 'English (UK)' },
  { value: 'de-DE', label: 'Deutsch' },
  { value: 'fr-FR', label: 'Francais' },
  { value: 'es-ES', label: 'Espanol' },
  { value: 'ja-JP', label: 'Japanese' },
];

/** @param {string | null} raw */
export function normalizeLocale(raw) {
  if (!raw) return DEFAULT_LOCALE;
  try {
    return Intl.getCanonicalLocales(raw)[0] ?? DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

/**
 * Formats a numeric amount with locale grouping and decimal separators.
 * Keeps up to 7 decimals (Stellar precision). Non-numeric input is returned unchanged.
 * @param {string | number} value
 * @param {string} [locale]
 */
export function formatAmount(value, locale = DEFAULT_LOCALE) {
  const number = typeof value === 'number' ? value : Number(value);
  if (value === '' || value === null || value === undefined || !Number.isFinite(number)) {
    return String(value ?? '');
  }
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 0, maximumFractionDigits: 7 }).format(number);
}

/**
 * Formats text like "10.5 XLM": the leading number is localized, the rest is kept.
 * @param {string} text
 * @param {string} [locale]
 */
export function formatAmountText(text, locale = DEFAULT_LOCALE) {
  const match = /^(-?\d+(?:\.\d+)?)(.*)$/.exec(String(text ?? ''));
  return match ? `${formatAmount(match[1], locale)}${match[2]}` : String(text ?? '');
}

/**
 * @param {string | number | Date} value
 * @param {string} [locale]
 */
export function formatDate(value, locale = DEFAULT_LOCALE) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unavailable';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(date);
}

export const localeStore = createPrefStore(LOCALE_STORAGE_KEY, normalizeLocale);

export function useLocalePreference() {
  return [localeStore.useValue(), (locale) => localeStore.set(locale)];
}
