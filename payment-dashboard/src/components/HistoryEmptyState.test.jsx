import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import HistoryEmptyState from './HistoryEmptyState';

describe('HistoryEmptyState', () => {
  it('shows first-use copy without a clear button', () => {
    render(<HistoryEmptyState kind="firstUse" onClearFilters={() => {}} />);
    expect(screen.getByTestId('history-empty-first-use')).toBeTruthy();
    expect(screen.queryByText('Clear filters')).toBeNull();
  });
  it('shows filtered-empty copy and clears filters', () => {
    const onClear = vi.fn();
    render(<HistoryEmptyState kind="filteredEmpty" onClearFilters={onClear} />);
    fireEvent.click(screen.getByText('Clear filters'));
    expect(onClear).toHaveBeenCalled();
  });
  it('renders nothing for null kind', () => {
    const { container } = render(<HistoryEmptyState kind={null} />);
    expect(container.firstChild).toBeNull();
  });
});
