import { LOCALE_OPTIONS, useLocalePreference } from '../utils/localeFormat';

/** Dropdown that lets the user pick the locale for amounts and dates. */
function LocaleSelect() {
  const [locale, setLocale] = useLocalePreference();
  return (
    <label className="locale-select">
      Format{' '}
      <select value={locale} onChange={(event) => setLocale(event.target.value)}>
        {LOCALE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default LocaleSelect;
