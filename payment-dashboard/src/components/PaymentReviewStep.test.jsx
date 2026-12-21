// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import PaymentReviewStep from './PaymentReviewStep';

afterEach(cleanup);

describe('PaymentReviewStep', () => {
  it('shows recipient and amount and confirms', () => {
    const onConfirm = vi.fn();
    render(<PaymentReviewStep recipient="alice" amount="12.5" onConfirm={onConfirm} onCancel={() => {}} />);
    expect(screen.getByTestId('review-recipient').textContent).toBe('alice');
    expect(screen.getByTestId('review-amount').textContent).toBe('12.5');
    fireEvent.click(screen.getByText('Confirm and authorize'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('cancels via Edit button and Escape without confirming', () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<PaymentReviewStep recipient="a" amount="1" onConfirm={onConfirm} onCancel={onCancel} />);
    fireEvent.click(screen.getByText('Edit'));
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
