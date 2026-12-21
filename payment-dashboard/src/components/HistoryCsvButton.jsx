import { downloadHistoryCsv } from '../utils/historyCsv';

function HistoryCsvButton({ rows, onDownload = downloadHistoryCsv }) {
  return (
    <button type="button" disabled={rows.length === 0} onClick={() => onDownload(rows)}>
      Download CSV ({rows.length})
    </button>
  );
}

export default HistoryCsvButton;
