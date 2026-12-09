import './common.css';

export default function ErrorMessage({ message, onRetry, retryLabel = 'Retry' }) {
  if (!message) return null;

  return (
    <div className="sl-error-box" role="alert">
      <span>{message}</span>
      {typeof onRetry === 'function' && (
        <button type="button" className="sl-retry-btn" onClick={onRetry}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}
