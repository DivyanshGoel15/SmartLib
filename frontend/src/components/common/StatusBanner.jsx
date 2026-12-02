import './common.css';

export default function StatusBanner({ type = 'info', message, onClose = null }) {
  if (!message) return null;

  return (
    <div className={`status-banner status-banner--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span>{message}</span>
      {typeof onClose === 'function' && (
        <button
          type="button"
          className="status-banner-close"
          onClick={onClose}
          aria-label="Dismiss message"
        >
          ×
        </button>
      )}
    </div>
  );
}
