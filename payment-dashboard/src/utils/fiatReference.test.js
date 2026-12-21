import { describe, expect, it } from 'vitest';
import { formatFiatReference } from './fiatReference';

const ok = { amount: '10', currency: 'USD', rate: 0.5, source: 'ExampleFeed', asOf: '2025-03-01T00:00:00Z' };

describe('formatFiatReference', () => {
  it('formats a sourced, timestamped value', () => {
    expect(formatFiatReference(ok)).toEqual({ value: '$5.00', source: 'ExampleFeed', asOf: '2025-03-01T00:00:00.000Z' });
  });
  it('returns null when source, timestamp or rate is missing/invalid', () => {
    expect(formatFiatReference({ ...ok, source: '' })).toBeNull();
    expect(formatFiatReference({ ...ok, asOf: undefined })).toBeNull();
    expect(formatFiatReference({ ...ok, asOf: 'nope' })).toBeNull();
    expect(formatFiatReference({ ...ok, rate: 0 })).toBeNull();
    expect(formatFiatReference({ ...ok, amount: 'x' })).toBeNull();
    expect(formatFiatReference({ ...ok, currency: 'NOPE!' })).toBeNull();
  });
});
