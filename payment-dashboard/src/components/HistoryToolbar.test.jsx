import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HistoryToolbar from './HistoryToolbar';

const f = { status: 'all', from: '', to: '' };

describe('HistoryToolbar', () => {
  it('shows filtered-empty state when filters hide all rows', () => {
    render(<HistoryToolbar hf={{ filters: f, setFilters() {}, reset() {}, rows: [], total: 3 }} />);
    expect(screen.getByTestId('history-empty-filtered')).toBeTruthy();
  });
  it('shows no empty state when rows exist', () => {
    render(<HistoryToolbar hf={{ filters: f, setFilters() {}, reset() {}, rows: [{}], total: 3 }} />);
    expect(screen.queryByTestId('history-empty-filtered')).toBeNull();
  });
});
