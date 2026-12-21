import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./TransactionDetailsResponsive.css', import.meta.url), 'utf8');

describe('TransactionDetailsResponsive.css', () => {
  it('defines a narrow-screen media query for the details row', () => {
    expect(css).toMatch(/@media \(max-width: 600px\)/);
    expect(css).toMatch(/\.details-row td\s*\{[^}]*display: block/);
  });

  it('wraps long hashes and keeps tap targets at least 44px', () => {
    expect(css).toMatch(/overflow-wrap: anywhere/);
    expect(css).toMatch(/min-height: 44px/);
  });
});
