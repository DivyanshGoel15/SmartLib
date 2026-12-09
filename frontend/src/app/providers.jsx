import { ErrorBoundary } from 'react-error-boundary';
import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from '../components/feedback/Toast';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import { AuthProvider } from '../context/AuthContext';

function GlobalErrorFallback({ error, resetErrorBoundary }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-red-600">
          Application Error
        </p>
        <h1 className="mt-2 text-xl font-semibold text-slate-900">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {error?.message || 'An unexpected rendering error occurred.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={resetErrorBoundary}>Try again</Button>
          <Button variant="outline" onClick={() => window.location.assign('/')}>
            Reload App
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default function AppProviders({ children }) {
  return (
    <ErrorBoundary FallbackComponent={GlobalErrorFallback}>
      <BrowserRouter>
        <AuthProvider>
          {children}
          <ToastProvider />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
