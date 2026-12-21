import HistoryFilters from './HistoryFilters';
import HistoryCsvButton from './HistoryCsvButton';
import HistoryEmptyState from './HistoryEmptyState';
import { getEmptyKind } from '../utils/historyFilters';
import './HistoryToolbar.css';

function HistoryToolbar({ hf }) {
  const kind = getEmptyKind({ length: hf.total }, hf.rows);
  return (
    <div className="history-toolbar">
      <HistoryFilters filters={hf.filters} onChange={hf.setFilters} />
      <HistoryCsvButton rows={hf.rows} />
      <HistoryEmptyState kind={kind} onClearFilters={hf.reset} />
    </div>
  );
}

export default HistoryToolbar;
