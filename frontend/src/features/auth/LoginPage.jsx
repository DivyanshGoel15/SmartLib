import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import './AuthPages.css';

export default function LoginPage() {
  const { login, isAuthenticated, role, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState(null);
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
    setStatusMessage(null);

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
      setStatusMessage({
        type: 'success',
        text: `Welcome back, ${user?.name || 'User'}. Redirecting...`,
      });
      const destination = intendedPath || getRoleHomePath(user?.role);
      navigate(destination, { replace: true });
    } catch (error) {
      setStatusMessage({
        type: 'error',
        text:
          error?.message ||
          'Incorrect email or password. Please check your details or create an account.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="sl-auth-page">
      <section className="sl-auth-intro">
        <Link to="/" className="sl-auth-brand">
          SMARTLIB
        </Link>

        <div className="sl-intro-copy">
          <p className="sl-auth-eyebrow">WELCOME BACK</p>
          <h1>
            Your library. Your space. <em>Your way.</em>
          </h1>
          <p>
            Sign in to continue to your SmartLib workspace and manage your
            library experience.
          </p>
        </div>

        <div className="sl-intro-features">
          <span>
            <b>01</b> DISCOVER
          </span>
          <span>
            <b>02</b> RESERVE
          </span>
          <span>
            <b>03</b> PRIORITISE
          </span>
        </div>
      </section>

      <section className="sl-auth-panel">
        <div className="sl-top-link">
          New to SmartLib? <Link to="/signup">Create account →</Link>
        </div>

        <div className="sl-form-wrap">
          <p className="sl-auth-eyebrow">SIGN IN</p>
          <h2>Welcome back.</h2>
          <p className="sl-form-subtitle">
            Enter your credentials to access your SmartLib account.
          </p>

          {statusMessage && (
            <div
              className={`sl-message ${statusMessage.type}`}
              role="alert"
              aria-live="polite"
            >
              {statusMessage.text}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="sl-field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                placeholder="you@university.edu"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
              />
              <small className="sl-field-error" id="login-email-error">
                {fieldErrors.email || ''}
              </small>
            </div>

            <div className="sl-field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  fieldErrors.password ? 'login-password-error' : undefined
                }
              />
              <small className="sl-field-error" id="login-password-error">
                {fieldErrors.password || ''}
              </small>
            </div>

            <button
              type="submit"
              className="sl-primary-button"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Login'}
              {!submitting && <span>→</span>}
            </button>
          </form>

          <div className="sl-login-note">
            <span>SmartLib</span> keeps your session token in browser session
            storage for the active session only.
          </div>
        </div>
      </section>
    </main>
  );
}
