import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ACADEMIC_DEPARTMENTS, ACADEMIC_YEARS } from '../../constants/library';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import './AuthPages.css';

const DEPARTMENTS = ACADEMIC_DEPARTMENTS;
const YEARS = ACADEMIC_YEARS;

function evaluatePassword(password) {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const isStrong = score === 5;
  return { checks, score, isStrong };
}

export default function SignupPage() {
  const { register, isAuthenticated, role: authRole, loading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [accountRole, setAccountRole] = useState('student');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const [studentId, setStudentId] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => evaluatePassword(password), [password]);

  if (!loading && isAuthenticated) {
    return <Navigate to={getRoleHomePath(authRole)} replace />;
  }

  const strengthBarClass = !password
    ? ''
    : strength.score < 3
      ? 'weak'
      : strength.score < 5
        ? 'medium'
        : 'strong';

  const strengthHint = !password
    ? 'Minimum 8 characters with uppercase, lowercase, number and special character.'
    : strength.score < 3
      ? 'Weak password — add uppercase, lowercase, numbers and symbols.'
      : strength.score < 5
        ? 'Almost there — meet all password requirements.'
        : 'Strong password.';

  const strengthWidth = `${[0, 20, 40, 60, 80, 100][strength.score]}%`;

  const handleRoleChange = (nextRole) => {
    setAccountRole(nextRole);
    if (nextRole !== 'student') {
      setYear('');
      setStudentId('');
      setRollNumber('');
      setFieldErrors((prev) => ({ ...prev, year: '' }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatusMessage(null);

    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const errors = {};

    if (trimmedName.length < 2) {
      errors.name = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      errors.email = 'Enter a valid email address.';
    }
    if (!department) {
      errors.department = 'Select a department.';
    }
    if (accountRole === 'student' && !year) {
      errors.year = 'Select your year.';
    }
    if (!strength.isStrong) {
      errors.password =
        'Use 8+ characters with uppercase, lowercase, number and special character.';
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const payload = {
        name: trimmedName,
        email: normalizedEmail,
        password,
        role: accountRole,
        department,
      };

      if (accountRole === 'student') {
        payload.year = year;
        if (studentId.trim()) payload.studentId = studentId.trim();
        if (rollNumber.trim()) payload.rollNumber = rollNumber.trim();
      }

      const data = await register(payload);
      setStatusMessage({
        type: 'success',
        text: 'Account created successfully. Entering your SmartLib workspace...',
      });
      navigate(getRoleHomePath(data?.user?.role || accountRole), { replace: true });
    } catch (error) {
      const errorMsg =
        error?.message || 'Failed to create account. Please try again.';
      setStatusMessage({ type: 'error', text: errorMsg });
      if (error?.status === 409 || errorMsg.toLowerCase().includes('email')) {
        setFieldErrors({ email: errorMsg });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isStudent = accountRole === 'student';

  return (
    <main className="sl-auth-page">
      <section className="sl-auth-intro">
        <Link to="/" className="sl-auth-brand">
          SMARTLIB
        </Link>

        <div className="sl-intro-copy">
          <p className="sl-auth-eyebrow">SMART LIBRARY EXPERIENCE</p>
          <h1>
            A smarter library starts with <em>better access.</em>
          </h1>
          <p>
            Join SmartLib to discover spaces, manage resources and stay
            connected to your university library.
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
          Already a member? <Link to="/login">Login →</Link>
        </div>

        <div className="sl-form-wrap">
          <p className="sl-auth-eyebrow">CREATE ACCOUNT</p>
          <h2>Welcome to SmartLib.</h2>
          <p className="sl-form-subtitle">
            Set up your account to enter the SmartLib workspace.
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
              <label htmlFor="signup-name">Full Name</label>
              <input
                id="signup-name"
                type="text"
                placeholder="Enter your full name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'signup-name-error' : undefined}
              />
              <small className="sl-field-error" id="signup-name-error">
                {fieldErrors.name || ''}
              </small>
            </div>

            <div className="sl-field">
              <label htmlFor="signup-email">University Email</label>
              <input
                id="signup-email"
                type="email"
                placeholder="you@university.edu"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'signup-email-error' : undefined}
              />
              <small className="sl-field-error" id="signup-email-error">
                {fieldErrors.email || ''}
              </small>
            </div>

            <div className="sl-field">
              <label htmlFor="signup-role">Account Type</label>
              <select
                id="signup-role"
                value={accountRole}
                onChange={(e) => handleRoleChange(e.target.value)}
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
              </select>
              <small className="sl-role-note">
                Student and faculty accounts open dedicated workspaces tailored
                to their role.
              </small>
            </div>

            <div className={isStudent ? 'sl-two-column' : undefined}>
              <div className="sl-field">
                <label htmlFor="signup-department">Department</label>
                <select
                  id="signup-department"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.department)}
                  aria-describedby={
                    fieldErrors.department ? 'signup-department-error' : undefined
                  }
                >
                  <option value="">Select department</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
                <small className="sl-field-error" id="signup-department-error">
                  {fieldErrors.department || ''}
                </small>
              </div>

              {isStudent && (
                <div className="sl-field">
                  <label htmlFor="signup-year">Year</label>
                  <select
                    id="signup-year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.year)}
                    aria-describedby={
                      fieldErrors.year ? 'signup-year-error' : undefined
                    }
                  >
                    <option value="">Select year</option>
                    {YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  <small className="sl-field-error" id="signup-year-error">
                    {fieldErrors.year || ''}
                  </small>
                </div>
              )}
            </div>

            {isStudent && (
              <div className="sl-two-column">
                <div className="sl-field">
                  <label htmlFor="signup-student-id">Student ID (Optional)</label>
                  <input
                    id="signup-student-id"
                    type="text"
                    placeholder="e.g. STU2026001"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                  />
                </div>

                <div className="sl-field">
                  <label htmlFor="signup-roll-number">Roll Number (Optional)</label>
                  <input
                    id="signup-roll-number"
                    type="text"
                    placeholder="e.g. 22CS101"
                    value={rollNumber}
                    onChange={(e) => setRollNumber(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div className="sl-two-column">
              <div className="sl-field">
                <label htmlFor="signup-password">Password</label>
                <input
                  id="signup-password"
                  type="password"
                  placeholder="Use upper, lower, number & symbol"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={
                    fieldErrors.password ? 'signup-password-error' : 'signup-password-hint'
                  }
                />
                <div className="sl-password-strength">
                  <div
                    className={strengthBarClass}
                    style={{ width: strengthWidth }}
                  />
                </div>
                <small className="sl-password-hint" id="signup-password-hint">
                  {strengthHint}
                </small>
                <small className="sl-field-error" id="signup-password-error">
                  {fieldErrors.password || ''}
                </small>
              </div>

              <div className="sl-field">
                <label htmlFor="signup-confirm-password">Confirm Password</label>
                <input
                  id="signup-confirm-password"
                  type="password"
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword
                      ? 'signup-confirm-error'
                      : undefined
                  }
                />
                <small className="sl-field-error" id="signup-confirm-error">
                  {fieldErrors.confirmPassword || ''}
                </small>
              </div>
            </div>

            <button
              type="submit"
              className="sl-primary-button"
              disabled={submitting}
            >
              {submitting ? 'Creating account...' : 'Create Account'}
              {!submitting && <span>→</span>}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
