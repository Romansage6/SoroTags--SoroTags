/**
 * Returns a reference fiat value, or null unless amount, rate, source and
 * asOf are all present and valid (we never show an unsourced value).
 */
export function formatFiatReference({ amount, currency, rate, source, asOf }) {
  const a = Number.parseFloat(amount);
  const r = Number(rate);
  const when = new Date(asOf);
  if (!Number.isFinite(a) || !Number.isFinite(r) || r <= 0) return null;
  if (!currency || !source || !asOf || Number.isNaN(when.getTime())) return null;
  let value;
  try {
    value = new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(a * r);
  } catch {
    return null;
  }
  return { value, source: String(source), asOf: when.toISOString() };
}
