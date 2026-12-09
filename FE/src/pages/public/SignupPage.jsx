import { ArrowRight, BookOpen } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import ErrorState from '../../components/feedback/ErrorState';
import { toast } from '../../components/feedback/Toast';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { getRoleHomePath } from '../../context/AuthContext';
import useAuth from '../../hooks/useAuth';
import { ACADEMIC_YEARS, DEPARTMENTS } from '../../utils/constants';

function evaluatePassword(password) {
  const checks = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  return { score, isStrong: score === 5 };
}

export default function SignupPage() {
  const { register, isAuthenticated, role: authRole, loading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [accountRole, setAccountRole] = useState('student');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [facultyCode, setFacultyCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const strength = useMemo(() => evaluatePassword(password), [password]);

  if (!loading && isAuthenticated) {
    return <Navigate to={getRoleHomePath(authRole)} replace />;
  }

  const handleRoleChange = (nextRole) => {
    setAccountRole(nextRole);
    if (nextRole !== 'student') {
      setYear('');
      setRollNumber('');
      setFieldErrors((prev) => ({ ...prev, year: '', rollNumber: '' }));
    } else {
      setFacultyCode('');
      setFieldErrors((prev) => ({ ...prev, facultyCode: '' }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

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
      errors.year = 'Select your academic year.';
    }
    if (accountRole === 'student' && !rollNumber.trim()) {
      errors.rollNumber = 'Enter your roll number.';
    }
    if (accountRole === 'faculty' && !facultyCode.trim()) {
      errors.facultyCode = 'Enter your faculty authorization code.';
    }
    if (!strength.isStrong) {
      errors.password =
        'Use 8+ characters with uppercase, lowercase, number, and special character.';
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
        payload.rollNumber = rollNumber.trim();
      } else if (accountRole === 'faculty') {
        payload.facultySecret = facultyCode.trim();
      }

      const data = await register(payload);
      toast.success('Account created successfully.');
      navigate(getRoleHomePath(data?.user?.role || accountRole), {
        replace: true,
      });
    } catch (error) {
      const errorMsg =
        error?.message || 'Failed to create account. Please try again.';
      setFormError(errorMsg);
      if (error?.status === 409 || errorMsg.toLowerCase().includes('email')) {
        setFieldErrors((prev) => ({ ...prev, email: errorMsg }));
      } else if (
        accountRole === 'faculty' &&
        (error?.status === 403 || errorMsg.toLowerCase().includes('code'))
      ) {
        setFieldErrors((prev) => ({ ...prev, facultyCode: errorMsg }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const isStudent = accountRole === 'student';

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#f3efe7] px-4 py-12 sm:px-6">
      <div className="mx-auto w-full max-w-xl">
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
            Create your SmartLib account
          </h1>
          <p className="mt-1 text-sm text-[#746b61]">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-[#5a4636] hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        <Card>
          {formError && (
            <div className="mb-4">
              <ErrorState title="Registration failed" message={formError} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="signup-name"
              label="Full Name"
              type="text"
              placeholder="Enter your full name"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={fieldErrors.name}
            />

            <Input
              id="signup-email"
              label="University Email"
              type="email"
              placeholder="you@university.edu"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
            />

            <Select
              id="signup-role"
              label="Account Type"
              value={accountRole}
              onChange={(e) => handleRoleChange(e.target.value)}
              options={[
                { value: 'student', label: 'Student' },
                { value: 'faculty', label: 'Faculty' },
              ]}
            />

            <div className={`grid gap-4 ${isStudent ? 'sm:grid-cols-2' : ''}`}>
              <Select
                id="signup-department"
                label="Department"
                placeholder="Select department"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                options={DEPARTMENTS}
                error={fieldErrors.department}
              />

              {isStudent && (
                <Select
                  id="signup-year"
                  label="Academic Year"
                  placeholder="Select year"
                  required
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  options={ACADEMIC_YEARS}
                  error={fieldErrors.year}
                />
              )}
            </div>

            {isStudent ? (
              <Input
                id="signup-roll-number"
                label="Roll Number"
                placeholder="e.g. 22CS101"
                required
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                error={fieldErrors.rollNumber}
              />
            ) : (
              <Input
                id="signup-faculty-code"
                label="Faculty Auth Code"
                type="password"
                placeholder="Enter faculty authorization code"
                autoComplete="off"
                required
                value={facultyCode}
                onChange={(e) => setFacultyCode(e.target.value)}
                error={fieldErrors.facultyCode}
              />
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Input
                  id="signup-password"
                  label="Password"
                  type="password"
                  placeholder="Min 8 chars, mixed case, number & symbol"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={fieldErrors.password}
                />
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full transition-all ${
                      strength.score < 3
                        ? 'bg-red-500'
                        : strength.score < 5
                          ? 'bg-amber-500'
                          : 'bg-green-600'
                    }`}
                    style={{ width: `${strength.score * 20}%` }}
                  />
                </div>
              </div>

              <Input
                id="signup-confirm-password"
                label="Confirm Password"
                type="password"
                placeholder="Re-enter password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={fieldErrors.confirmPassword}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              loading={submitting}
            >
              {submitting ? 'Creating account...' : 'Create Account'}
              {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
