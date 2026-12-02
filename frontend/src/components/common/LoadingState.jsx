import './common.css';

export default function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <p>{message}</p>
    </div>
  );
}
