import Dialog from './Dialog';

/**
 * @param {{ kind: 'connect'|'disconnect', onConfirm: () => void, onCancel: () => void }} props
 */
function WalletChangeConfirmDialog({ kind, onConfirm, onCancel }) {
  const verb = kind === 'disconnect' ? 'disconnect' : 'change';
  return (
    <Dialog className="wallet-change-dialog" titleId="wallet-change-title" onClose={onCancel}>
      <h2 id="wallet-change-title" style={{ marginTop: 0 }}>
        Payment in progress
      </h2>
      <p>
        You have an unsent payment draft. Do you want to {verb} your wallet? The
        draft may no longer match the active wallet.
      </p>
      <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
        <button type="button" onClick={onCancel}>
          Keep current wallet
        </button>
        <button type="button" onClick={onConfirm}>
          Yes, {verb} wallet
        </button>
      </div>
    </Dialog>
  );
}

export default WalletChangeConfirmDialog;
