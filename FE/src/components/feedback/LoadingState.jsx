import Spinner from '../ui/Spinner';

/**
 * Reusable LoadingState feedback component.
 *
 * @param {Object} props
 * @param {string} [props.message='Loading...']
 * @param {boolean} [props.fullScreen=false]
 */
export default function LoadingState({
  message = 'Loading...',
  fullScreen = false,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 px-6 py-10 text-sm text-slate-500 ${
        fullScreen ? 'min-h-[70vh]' : ''
      }`}
    >
      <Spinner size="md" />
      <span>{message}</span>
    </div>
  );
}
