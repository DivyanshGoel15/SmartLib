import './common.css';

export default function Loader({ message = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`sl-loader ${fullScreen ? 'sl-loader--fullscreen' : ''}`}
      role="status"
      aria-live="polite"
    >
      <div className="sl-loader-spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
