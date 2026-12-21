import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import FiatReferenceValue from './FiatReferenceValue';

describe('FiatReferenceValue', () => {
  it('shows value with source and timestamp', () => {
    render(<FiatReferenceValue amount="10" currency="USD" rate={0.5} source="ExampleFeed" asOf="2025-03-01T00:00:00Z" />);
    expect(screen.getByText(/\$5\.00/)).toBeTruthy();
    expect(screen.getByText(/ExampleFeed/)).toBeTruthy();
  });
  it('renders nothing without a source', () => {
    const { container } = render(<FiatReferenceValue amount="10" currency="USD" rate={0.5} asOf="2025-03-01T00:00:00Z" />);
    expect(container.firstChild).toBeNull();
  });
});
