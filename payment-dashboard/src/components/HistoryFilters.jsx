import { isInvalidRange } from '../utils/historyFilters';

function HistoryFilters({ filters, onChange }) {
  const set = (patch) => onChange({ ...filters, ...patch });
  const invalid = isInvalidRange(filters);
  return (
    <div className="history-filters">
      <label>
        Status
        <select value={filters.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="all">All</option>
          <option value="Success">Success</option>
          <option value="Failed">Failed</option>
        </select>
      </label>
      <label>
        From
        <input type="date" value={filters.from} onChange={(e) => set({ from: e.target.value })} />
      </label>
      <label>
        To
        <input type="date" value={filters.to} onChange={(e) => set({ to: e.target.value })} />
      </label>
      {invalid && <span role="alert">The start date must be on or before the end date.</span>}
    </div>
  );
}

export default HistoryFilters;
