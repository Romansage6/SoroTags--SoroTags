import { useFirstRunGuide } from '../hooks/useFirstRunGuide';

const STEPS = [
  'Connect your Stellar wallet.',
  'Register a tag (a short username) for your wallet address.',
  'Send payments to anyone by typing their tag instead of a long address.',
];

export default function FirstRunGuide() {
  const { visible, dismiss } = useFirstRunGuide();
  if (!visible) return null;
  return (
    <section className="first-run-guide" aria-label="Getting started">
      <h2>Getting started</h2>
      <ol>
        {STEPS.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <button type="button" onClick={dismiss}>Got it</button>
    </section>
  );
}
