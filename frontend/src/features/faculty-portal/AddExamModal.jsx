import { useEffect, useMemo, useRef, useState } from 'react';
import { createExam } from '../../api/examsApi';
import { ACADEMIC_DEPARTMENTS, EXAM_YEARS } from '../../constants/library';
import { useAuth } from '../../context/AuthContext';

const STANDARD_DEPARTMENTS = ACADEMIC_DEPARTMENTS;
const YEARS = EXAM_YEARS;

function buildInitialForm(user) {
  return {
    name: '',
    department: user?.department || '',
    year: '',
    startDate: '',
    endDate: '',
    time: '',
    venue: '',
    facultyName: user?.name || '',
  };
}

export default function AddExamModal({
  isOpen = true,
  onClose,
  onSuccess,
  onCreateExam = createExam,
}) {
  const { user, role } = useAuth();
  const isFacultyUser = String(role || '').toLowerCase() === 'faculty';

  const departments = useMemo(() => {
    if (user?.department && !STANDARD_DEPARTMENTS.includes(user.department)) {
      return [...STANDARD_DEPARTMENTS, user.department];
    }
    return STANDARD_DEPARTMENTS;
  }, [user?.department]);

  const [form, setForm] = useState(() => buildInitialForm(user));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(buildInitialForm(user));
    setError('');
  }, [isOpen, user]);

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
    const department = form.department.trim();
    const year = form.year.trim();
    const startDate = form.startDate;
    const endDate = form.endDate;
    const time = form.time.trim();
    const venue = form.venue.trim();
    const facultyName = form.facultyName.trim();

    if (!name || !department || !startDate || !endDate) {
      setError('Please fill in all required fields.');
      return;
    }

    const startObj = new Date(`${startDate}T00:00:00`);
    const endObj = new Date(`${endDate}T00:00:00`);
    if (Number.isNaN(startObj.getTime()) || Number.isNaN(endObj.getTime())) {
      setError('Please enter valid start and end dates.');
      return;
    }

    if (endObj < startObj) {
      setError('End date cannot be earlier than start date.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      const payload = {
        name,
        department,
        startDate,
        endDate,
      };
      if (year) payload.year = year;
      if (time) payload.time = time;
      if (venue) payload.venue = venue;
      if (facultyName) payload.facultyName = facultyName;

      const response = await onCreateExam(payload);
      setForm(buildInitialForm(user));
      await onSuccess?.(response?.data || response);
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Failed to schedule examination. Please try again.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      className="sl-faculty-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-exam-modal-title"
      onClick={handleBackdropClick}
    >
      <div className="sl-faculty-modal-card">
        <button
          type="button"
          className="sl-faculty-modal-close"
          aria-label="Close modal"
          disabled={submitting}
          onClick={() => onClose?.()}
        >
          ×
        </button>

        <p className="sl-eyebrow">ADD EXAMINATION</p>
        <h2 id="add-exam-modal-title">Schedule exam.</h2>

        <form onSubmit={handleSubmit} noValidate>
          <div className="sl-faculty-field">
            <label htmlFor="faculty-exam-name">Exam Name *</label>
            <input
              id="faculty-exam-name"
              type="text"
              placeholder="e.g. Internal Assessment — DBMS"
              value={form.name}
              onChange={handleChange('name')}
              disabled={submitting}
              required
            />
          </div>

          <div className="sl-faculty-two-col">
            <div className="sl-faculty-field">
              <label htmlFor="faculty-exam-department">Department *</label>
              <select
                id="faculty-exam-department"
                value={form.department}
                onChange={handleChange('department')}
                disabled={submitting || (isFacultyUser && Boolean(user?.department))}
                required
              >
                <option value="">Select department</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="sl-faculty-field">
              <label htmlFor="faculty-exam-year">Year (Optional)</label>
              <select
                id="faculty-exam-year"
                value={form.year}
                onChange={handleChange('year')}
                disabled={submitting}
              >
                <option value="">Default (All Years)</option>
                {YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sl-faculty-two-col">
            <div className="sl-faculty-field">
              <label htmlFor="faculty-exam-start">Start Date *</label>
              <input
                id="faculty-exam-start"
                type="date"
                value={form.startDate}
                onChange={handleChange('startDate')}
                disabled={submitting}
                required
              />
            </div>

            <div className="sl-faculty-field">
              <label htmlFor="faculty-exam-end">End Date *</label>
              <input
                id="faculty-exam-end"
                type="date"
                min={form.startDate || undefined}
                value={form.endDate}
                onChange={handleChange('endDate')}
                disabled={submitting}
                required
              />
            </div>
          </div>

          <div className="sl-faculty-two-col">
            <div className="sl-faculty-field">
              <label htmlFor="faculty-exam-time">Time (Optional)</label>
              <input
                id="faculty-exam-time"
                type="text"
                placeholder="e.g. 10:00 AM - 01:00 PM"
                value={form.time}
                onChange={handleChange('time')}
                disabled={submitting}
              />
            </div>

            <div className="sl-faculty-field">
              <label htmlFor="faculty-exam-venue">Venue (Optional)</label>
              <input
                id="faculty-exam-venue"
                type="text"
                placeholder="e.g. Block A — Hall 204"
                value={form.venue}
                onChange={handleChange('venue')}
                disabled={submitting}
              />
            </div>
          </div>

          <div className="sl-faculty-field">
            <label htmlFor="faculty-exam-faculty-name">
              Faculty Name (Optional)
            </label>
            <input
              id="faculty-exam-faculty-name"
              type="text"
              placeholder="e.g. Dr. Ananya Verma"
              value={form.facultyName}
              onChange={handleChange('facultyName')}
              disabled={submitting || isFacultyUser}
            />
          </div>

          {error && (
            <div className="sl-error-box sl-faculty-modal-error" role="alert">
              <span>{error}</span>
            </div>
          )}

          <div className="sl-faculty-modal-actions">
            <button
              type="button"
              className="sl-faculty-secondary-btn"
              disabled={submitting}
              onClick={() => onClose?.()}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="sl-faculty-primary-btn"
              disabled={submitting}
            >
              {submitting ? 'Scheduling...' : 'Save Examination →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
