import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from '../ui/Button';

/**
 * Reusable ErrorState feedback component with optional retry action.
 *
 * @param {Object} props
 * @param {string} [props.title='Something went wrong']
 * @param {string} [props.message]
 * @param {Function} [props.onRetry]
 * @param {string} [props.retryLabel='Try again']
 */
export default function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load this section. Please try again.',
  onRetry,
  retryLabel = 'Try again',
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
        <div>
          <h3 className="text-sm font-semibold text-red-900">{title}</h3>
          <p className="mt-1 text-sm text-red-700">{message}</p>
        </div>
      </div>
      {typeof onRetry === 'function' && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
