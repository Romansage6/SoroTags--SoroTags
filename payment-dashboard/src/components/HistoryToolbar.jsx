import HistoryFilters from './HistoryFilters';
import './HistoryToolbar.css';

function HistoryToolbar({ hf }) {
  return (
    <div className="history-toolbar">
      <HistoryFilters filters={hf.filters} onChange={hf.setFilters} />
    </div>
  );
}

export default HistoryToolbar;
