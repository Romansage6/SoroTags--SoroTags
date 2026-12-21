import { describe, expect, it } from 'vitest';
import { filterHistory, getEmptyKind, hasActiveFilters, isInvalidRange } from './historyFilters';

const rows = [
  { id: '1', status: 'Success', createdAt: '2025-03-01T12:00:00' },
  { id: '2', status: 'Failed', createdAt: '2025-03-05T12:00:00' },
  { id: '3', status: 'Success', createdAt: 'garbage' },
];

describe('historyFilters', () => {
  it('returns everything by default', () => {
    expect(filterHistory(rows)).toHaveLength(3);
  });
  it('filters by status', () => {
    expect(filterHistory(rows, { status: 'Failed', from: '', to: '' }).map((r) => r.id)).toEqual(['2']);
  });
  it('filters by inclusive date range and drops invalid dates', () => {
    const out = filterHistory(rows, { status: 'all', from: '2025-03-01', to: '2025-03-01' });
    expect(out.map((r) => r.id)).toEqual(['1']);
  });
  it('combines status and dates', () => {
    expect(filterHistory(rows, { status: 'Failed', from: '2025-03-01', to: '2025-03-01' })).toEqual([]);
  });
  it('detects reversed ranges and active filters', () => {
    expect(isInvalidRange({ status: 'all', from: '2025-03-05', to: '2025-03-01' })).toBe(true);
    expect(hasActiveFilters({ status: 'all', from: '', to: '' })).toBe(false);
    expect(hasActiveFilters({ status: 'Failed', from: '', to: '' })).toBe(true);
  });
  it('distinguishes first use from filtered empty', () => {
    expect(getEmptyKind([], [])).toBe('firstUse');
    expect(getEmptyKind(rows, [])).toBe('filteredEmpty');
    expect(getEmptyKind(rows, rows)).toBeNull();
  });
});
