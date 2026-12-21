import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import HistoryFilters from './HistoryFilters';

const base = { status: 'all', from: '', to: '' };

describe('HistoryFilters', () => {
  it('emits status changes', () => {
    const onChange = vi.fn();
    render(<HistoryFilters filters={base} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'Failed' } });
    expect(onChange).toHaveBeenCalledWith({ ...base, status: 'Failed' });
  });
  it('emits date changes', () => {
    const onChange = vi.fn();
    render(<HistoryFilters filters={base} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2025-03-01' } });
    expect(onChange).toHaveBeenCalledWith({ ...base, from: '2025-03-01' });
  });
  it('warns on a reversed range', () => {
    render(<HistoryFilters filters={{ ...base, from: '2025-03-05', to: '2025-03-01' }} onChange={() => {}} />);
    expect(screen.getByRole('alert')).toBeTruthy();
  });
});
