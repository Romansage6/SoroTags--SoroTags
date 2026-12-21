import { describe, expect, it } from 'vitest';
import { buildHistoryCsv, csvCell } from './historyCsv';

describe('historyCsv', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('a\nb')).toBe('"a\nb"');
  });
  it('neutralises formula injection', () => {
    for (const v of ['=1+1', '+1', '-1', '@x', '\tx', '\rx']) {
      expect(csvCell(v).replace(/^"/, '').startsWith("'")).toBe(true);
    }
  });
  it('handles null and undefined', () => {
    expect(csvCell(null)).toBe('');
    expect(csvCell(undefined)).toBe('');
  });
  it('builds header plus exactly the given rows', () => {
    const csv = buildHistoryCsv([
      { id: '1', createdAt: '2025-03-01T12:00:00Z', direction: 'Sent', counterparty: 'G1', amount: '5 XLM', asset: 'XLM', status: 'Success', type: 'payment', transactionHash: 'h' },
    ]);
    const lines = csv.trim().split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe('1,2025-03-01T12:00:00Z,Sent,G1,5 XLM,XLM,Success,payment,h');
  });
  it('emits only a header for no rows', () => {
    expect(buildHistoryCsv([]).trim().split('\r\n')).toHaveLength(1);
  });
});
