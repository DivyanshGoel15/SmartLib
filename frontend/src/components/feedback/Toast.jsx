import { Toaster, toast } from 'sonner';

/**
 * Global Toast provider using Sonner.
 * Mount once at app root (providers.jsx) and trigger notifications via `toast.success(...)` / `toast.error(...)`.
 */
export function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        duration: 4000,
      }}
    />
  );
}

export { toast };
