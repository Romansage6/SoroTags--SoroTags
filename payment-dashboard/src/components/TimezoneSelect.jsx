import { TIMEZONE_OPTIONS, useTimezonePreference } from '../utils/timezoneFormat';

/** Dropdown that lets the user pick the time zone for transaction timestamps. */
function TimezoneSelect() {
  const [timeZone, setTimeZone] = useTimezonePreference();
  return (
    <label className="timezone-select">
      Time zone{' '}
      <select value={timeZone} onChange={(event) => setTimeZone(event.target.value)}>
        {TIMEZONE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default TimezoneSelect;
