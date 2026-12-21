import { createPrefStore } from './prefStore';

export const TIMEZONE_STORAGE_KEY = 'stellar-tags:timezone';
export const LOCAL_TIMEZONE = 'local';

export const TIMEZONE_OPTIONS = [
  { value: LOCAL_TIMEZONE, label: 'Browser local time' },
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'New York' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Africa/Lagos', label: 'Lagos' },
  { value: 'Asia/Tokyo', label: 'Tokyo' },
];

/** @param {string} zone */
export function isValidTimeZone(zone) {
  if (typeof zone !== 'string' || !zone) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** @param {string | null} raw */
export function normalizeTimeZone(raw) {
  if (raw === LOCAL_TIMEZONE) return LOCAL_TIMEZONE;
  return raw && isValidTimeZone(raw) ? raw : LOCAL_TIMEZONE;
}

/**
 * Formats a timestamp in the chosen time zone. Returns "Unavailable" for bad input.
 * @param {string | number | Date} value
 * @param {string} [timeZone]
 * @param {string | string[]} [locale]
 */
export function formatTimestamp(value, timeZone = LOCAL_TIMEZONE, locale) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Unavailable';
  const options = { dateStyle: 'medium', timeStyle: 'long' };
  if (timeZone !== LOCAL_TIMEZONE && isValidTimeZone(timeZone)) {
    options.timeZone = timeZone;
  }
  return new Intl.DateTimeFormat(locale, options).format(date);
}

export const timezoneStore = createPrefStore(TIMEZONE_STORAGE_KEY, normalizeTimeZone);

export function useTimezonePreference() {
  return [timezoneStore.useValue(), (zone) => timezoneStore.set(zone)];
}
