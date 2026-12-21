// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PrimaryTagSelector, { promoteAliasToPrimary } from './PrimaryTagSelector';

afterEach(cleanup);
const tags = [{ username: 'alice', isPrimary: true }, { username: 'alice2' }];

describe('PrimaryTagSelector', () => {
  it('promotes the chosen tag', async () => {
    const onPromote = vi.fn().mockResolvedValue({});
    const onChanged = vi.fn();
    render(<PrimaryTagSelector tags={tags} onPromote={onPromote} onChanged={onChanged} />);
    fireEvent.change(screen.getByLabelText('Primary tag'), { target: { value: 'alice2' } });
    fireEvent.click(screen.getByText('Set as primary'));
    await waitFor(() => expect(onChanged).toHaveBeenCalledWith('alice2'));
    expect(onPromote).toHaveBeenCalledWith('alice2');
  });

  it('does nothing when the current primary is selected', () => {
    const onPromote = vi.fn();
    render(<PrimaryTagSelector tags={tags} onPromote={onPromote} />);
    fireEvent.click(screen.getByText('Set as primary'));
    expect(onPromote).not.toHaveBeenCalled();
  });

  it('shows an error when promotion fails', async () => {
    const onPromote = vi.fn().mockRejectedValue(new Error('Not owner'));
    render(<PrimaryTagSelector tags={tags} onPromote={onPromote} />);
    fireEvent.change(screen.getByLabelText('Primary tag'), { target: { value: 'alice2' } });
    fireEvent.click(screen.getByText('Set as primary'));
    expect((await screen.findByRole('alert')).textContent).toBe('Not owner');
  });

  it('renders nothing with fewer than two tags', () => {
    const { container } = render(<PrimaryTagSelector tags={[tags[0]]} />);
    expect(container.innerHTML).toBe('');
  });

  it('api helper posts to the primary route and surfaces errors', async () => {
    const ok = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ username: 'a' }) });
    await promoteAliasToPrimary('a b', { signature: 's' }, ok);
    expect(ok.mock.calls[0][0]).toMatch(/\/aliases\/a%20b\/primary$/);
    const bad = vi.fn().mockResolvedValue({ ok: false, status: 403, json: async () => ({ error: 'nope' }) });
    await expect(promoteAliasToPrimary('a', {}, bad)).rejects.toThrow('nope');
  });
});
