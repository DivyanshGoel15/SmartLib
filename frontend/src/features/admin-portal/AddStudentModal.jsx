import { useEffect, useRef, useState } from 'react';
import { createStudent } from '../../api/usersApi';
import { ACADEMIC_DEPARTMENTS, ACADEMIC_YEARS } from '../../constants/library';

const DEPARTMENTS = ACADEMIC_DEPARTMENTS;
const YEARS = ACADEMIC_YEARS;

const INITIAL_FORM = {
  name: '',
  studentId: '',
  email: '',
  department: '',
  year: '',
  password: '',
};

export default function AddStudentModal({
  isOpen = true,
  onClose,
  onSuccess,
  onCreateStudent = createStudent,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(INITIAL_FORM);
    setError('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submittingRef.current) {
        onClose?.();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError('');
  };

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !submitting) {
      onClose?.();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const name = form.name.trim();
    const studentId = form.studentId.trim();
    const email = form.email.trim().toLowerCase();
    const department = form.department.trim();
    const year = form.year.trim();
    const password = form.password;

    if (!name || !studentId || !email || !department || !password) {
      setError('Please fill in all required fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const payload = {
        name,
        studentId,
        email,
        department,
        password,
      };
      if (year) {
        payload.year = year;
      }

      const response = await onCreateStudent(payload);
      setForm(INITIAL_FORM);
      await onSuccess?.(response?.data || response);
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Failed to add student. Please try again.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      className="sl-admin-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-student-modal-title"
      onClick={handleBackdropClick}
    >
      <div className="sl-admin-modal-card">
        <button
          type="button"
          className="sl-admin-modal-close"
          aria-label="Close modal"
          disabled={submitting}
          onClick={() => onClose?.()}
        >
          ×
        </button>

        <p className="sl-eyebrow">STUDENT MANAGEMENT</p>
        <h2 id="add-student-modal-title">Add student.</h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className="sl-admin-field">
            <label htmlFor="admin-student-name">Student Name *</label>
            <input
              id="admin-student-name"
              type="text"
              placeholder="e.g. Rahul Sharma"
              value={form.name}
              onChange={handleChange('name')}
              disabled={submitting}
              required
            />
          </div>

          <div className="sl-admin-two-col">
            <div className="sl-admin-field">
              <label htmlFor="admin-student-id">Student ID *</label>
              <input
                id="admin-student-id"
                type="text"
                placeholder="e.g. STU2026001"
                value={form.studentId}
                onChange={handleChange('studentId')}
                disabled={submitting}
                required
              />
            </div>

            <div className="sl-admin-field">
              <label htmlFor="admin-student-email">Email *</label>
              <input
                id="admin-student-email"
                type="email"
                placeholder="student@example.com"
                value={form.email}
                onChange={handleChange('email')}
                disabled={submitting}
                required
              />
            </div>
          </div>

          <div className="sl-admin-two-col">
            <div className="sl-admin-field">
              <label htmlFor="admin-student-department">Department *</label>
              <select
                id="admin-student-department"
                value={form.department}
                onChange={handleChange('department')}
                disabled={submitting}
                required
              >
                <option value="">Select department</option>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="sl-admin-field">
              <label htmlFor="admin-student-year">Year (Optional)</label>
              <select
                id="admin-student-year"
                value={form.year}
                onChange={handleChange('year')}
                disabled={submitting}
              >
                <option value="">Default (1st Year)</option>
                {YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sl-admin-field">
            <label htmlFor="admin-student-password">Temporary Password *</label>
            <input
              id="admin-student-password"
              type="password"
              placeholder="Minimum 6 characters"
              value={form.password}
              onChange={handleChange('password')}
              disabled={submitting}
              required
            />
          </div>

          {error && (
            <div className="sl-error-box sl-admin-modal-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="sl-admin-modal-actions">
            <button
              type="button"
              className="sl-admin-secondary-btn"
              disabled={submitting}
              onClick={() => onClose?.()}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="sl-admin-primary-btn"
              disabled={submitting}
            >
              {submitting ? 'Adding Student...' : 'Add Student →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
