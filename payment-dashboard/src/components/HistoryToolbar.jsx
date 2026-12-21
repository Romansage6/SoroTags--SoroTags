import HistoryFilters from './HistoryFilters';
import HistoryEmptyState from './HistoryEmptyState';
import { getEmptyKind } from '../utils/historyFilters';
import './HistoryToolbar.css';

function HistoryToolbar({ hf }) {
  const kind = getEmptyKind({ length: hf.total }, hf.rows);
  return (
    <div className="history-toolbar">
      <HistoryFilters filters={hf.filters} onChange={hf.setFilters} />
      <HistoryEmptyState kind={kind} onClearFilters={hf.reset} />
    </div>
  );
}

export default HistoryToolbar;
