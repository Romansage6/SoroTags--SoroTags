import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import HistoryCsvButton from './HistoryCsvButton';

describe('HistoryCsvButton', () => {
  it('downloads exactly the rows it is given', () => {
    const onDownload = vi.fn();
    const rows = [{ id: '1' }];
    render(<HistoryCsvButton rows={rows} onDownload={onDownload} />);
    fireEvent.click(screen.getByRole('button'));
    expect(onDownload).toHaveBeenCalledWith(rows);
  });
  it('is disabled with no rows', () => {
    render(<HistoryCsvButton rows={[]} onDownload={() => {}} />);
    expect(screen.getByRole('button').disabled).toBe(true);
  });
});
