import { useEffect } from 'react';
import StatusBanner from '../../../components/common/StatusBanner';

export default function ConfirmActionModal({
  isOpen,
  eyebrow = 'CONFIRM ACTION',
  title,
  message,
  confirmLabel = 'Confirm',
  confirmVariant = 'primary',
  isBusy = false,
  error = '',
  onConfirm,
  onClose
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = event => {
      if (event.key === 'Escape' && !isBusy) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isBusy, onClose]);

  if (!isOpen) return null;

  const confirmClass = confirmVariant === 'danger' ? 'btn-danger' : 'btn-primary';

  return (
    <div
      className="reserve-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
      onClick={event => {
        if (event.target === event.currentTarget && !isBusy) {
          onClose();
        }
      }}
    >
      <div className="reserve-modal-card">
        <button
          type="button"
          className="reserve-modal-close"
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close confirmation dialog"
        >
          ×
        </button>

        <p className="reservations-eyebrow">{eyebrow}</p>
        <h2 id="confirm-action-title">{title}</h2>
        <p className="reservations-subtitle">{message}</p>

        {error && (
          <div style={{ marginTop: 16 }}>
            <StatusBanner type="error" message={error} />
          </div>
        )}

        <div className="reserve-modal-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={isBusy}
          >
            Cancel
          </button>
          <button
            type="button"
            className={confirmClass}
            onClick={onConfirm}
            disabled={isBusy}
          >
            {isBusy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
