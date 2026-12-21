import { formatFiatReference } from '../utils/fiatReference';

/** Presentational only: renders nothing unless a sourced, timestamped rate is supplied. */
function FiatReferenceValue(props) {
  const ref = formatFiatReference(props);
  if (!ref) return null;
  return (
    <span className="fiat-reference">
      ≈ {ref.value} <small>(reference: {ref.source}, as of <time dateTime={ref.asOf}>{ref.asOf}</time>)</small>
    </span>
  );
}

export default FiatReferenceValue;
