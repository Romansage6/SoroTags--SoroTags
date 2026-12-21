function HistoryEmptyState({ kind, onClearFilters }) {
  if (kind === 'firstUse') {
    return (
      <div className="history-empty" data-testid="history-empty-first-use">
        No transactions yet. Payments you send or receive will appear here.
      </div>
    );
  }
  if (kind === 'filteredEmpty') {
    return (
      <div className="history-empty" data-testid="history-empty-filtered">
        No transactions match the current filters.
        {onClearFilters && (
          <button type="button" onClick={onClearFilters}>
            Clear filters
          </button>
        )}
      </div>
    );
  }
  return null;
}

export default HistoryEmptyState;
