import { ArrowRight, BookOpen } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import ErrorState from '../../components/feedback/ErrorState';
import { toast } from '../../components/feedback/Toast';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import { getRoleHomePath } from '../../context/AuthContext';
import useAuth from '../../hooks/useAuth';

export default function LoginPage() {
  const { login, isAuthenticated, role, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const intendedFrom = location.state?.from;
  const intendedPath = intendedFrom?.pathname
    ? `${intendedFrom.pathname}${intendedFrom.search || ''}${intendedFrom.hash || ''}`
    : null;

  if (!loading && isAuthenticated) {
    return <Navigate to={intendedPath || getRoleHomePath(role)} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const normalizedEmail = email.trim().toLowerCase();
    const errors = {};

    if (!normalizedEmail) {
      errors.email = 'Enter your email.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Enter your password.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const data = await login({ email: normalizedEmail, password });
      const user = data?.user;
      toast.success(`Welcome back, ${user?.name || 'User'}.`);
      navigate(intendedPath || getRoleHomePath(user?.role), { replace: true });
    } catch (error) {
      setFormError(
        error?.message ||
          'Incorrect email or password. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#f3efe7] px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold tracking-[0.2em] text-[#171614]"
          >
            <span className="flex h-9 w-9 items-center justify-center bg-[#171614] text-[#b59a68]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <span>SMARTLIB</span>
          </Link>
          <h1 className="mt-4 font-['Playfair_Display',Georgia,serif] text-2xl font-normal text-[#211f1c]">
            Sign in to your account
          </h1>
          <p className="mt-1 text-sm text-[#746b61]">
            New to SmartLib?{' '}
            <Link to="/signup" className="font-medium text-[#5a4636] hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <Card>
          {formError && (
            <div className="mb-4">
              <ErrorState title="Sign in failed" message={formError} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="login-email"
              label="University Email"
              type="email"
              placeholder="you@university.edu"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
            />

            <Input
              id="login-password"
              label="Password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
            />

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </Button>
          </form>

          <p className="mt-5 border-t border-slate-200 pt-4 text-xs text-slate-500">
            Your session token is stored in browser session storage for the
            active session only.
          </p>
        </Card>
      </div>
    </div>
  );
}
