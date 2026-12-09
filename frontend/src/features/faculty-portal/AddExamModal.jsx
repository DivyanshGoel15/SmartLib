import { useEffect, useId, useMemo, useState } from 'react';
import { createExam } from '../../api/examsApi';
import ErrorState from '../../components/feedback/ErrorState';
import { toast } from '../../components/feedback/Toast';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import { ACADEMIC_DEPARTMENTS, EXAM_YEARS } from '../../constants/library';
import useAuth from '../../hooks/useAuth';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDateInput(value) {
  const trimmed = String(value || '').trim();
  if (!DATE_PATTERN.test(trimmed)) return null;
  const parsed = new Date(`${trimmed}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  const [year, month, day] = trimmed.split('-').map(Number);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() + 1 !== month ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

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

/**
 * Modal form for scheduling an examination via Bearer JWT-authenticated POST /api/exams.
 * Validates required fields, date range (endDate >= startDate), and academic year,
 * omitting blank optional fields from the API payload and preserving inputs on error.
 */
export default function AddExamModal({
  isOpen = false,
  onClose,
  onSuccess,
  onCreateExam = createExam,
}) {
  const formId = useId();
  const { user, role } = useAuth();
  const isFacultyUser = String(role || '').toLowerCase() === 'faculty';

  const departments = useMemo(() => {
    if (user?.department && !ACADEMIC_DEPARTMENTS.includes(user.department)) {
      return [...ACADEMIC_DEPARTMENTS, user.department];
    }
    return ACADEMIC_DEPARTMENTS;
  }, [user?.department]);

  const [form, setForm] = useState(() => buildInitialForm(user));
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(buildInitialForm(user));
    setFieldErrors({});
    setApiError('');
  }, [isOpen, user]);

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (apiError) {
      setApiError('');
    }
  };

  const handleClose = () => {
    if (submitting) return;
    onClose?.();
  };

  const validateForm = () => {
    const errors = {};
    const name = form.name.trim();
    const department = form.department.trim();
    const year = form.year.trim();
    const startDate = form.startDate.trim();
    const endDate = form.endDate.trim();

    if (!name) {
      errors.name = 'Exam name is required.';
    }
    if (!department) {
      errors.department = 'Please select a department.';
    }
    if (year && !EXAM_YEARS.includes(year)) {
      errors.year =
        'Academic year must be All Years, 1st Year, 2nd Year, 3rd Year, or 4th Year.';
    }

    const startObj = startDate ? parseDateInput(startDate) : null;
    if (!startDate) {
      errors.startDate = 'Start date is required.';
    } else if (!startObj) {
      errors.startDate = 'Enter a valid start date.';
    }

    if (endDate) {
      const endObj = parseDateInput(endDate);
      if (!endObj) {
        errors.endDate = 'Enter a valid end date.';
      } else if (startObj && endObj < startObj) {
        errors.endDate = 'End date cannot be earlier than start date.';
      }
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const payload = {
        name: form.name.trim(),
        department: form.department.trim(),
        startDate: form.startDate.trim(),
      };

      const year = form.year.trim();
      const endDate = form.endDate.trim();
      const time = form.time.trim();
      const venue = form.venue.trim();
      const facultyName = form.facultyName.trim();

      if (year) payload.year = year;
      if (endDate) payload.endDate = endDate;
      if (time) payload.time = time;
      if (venue) payload.venue = venue;
      if (facultyName) payload.facultyName = facultyName;

      const response = await onCreateExam(payload);
      const created = response?.data || response;
      setForm(buildInitialForm(user));
      toast.success(
        created?.name
          ? `Examination "${created.name}" scheduled.`
          : 'Examination scheduled successfully.'
      );
      await onSuccess?.(created);
      onClose?.();
    } catch (err) {
      const message =
        err?.message || 'Failed to schedule examination. Please try again.';
      setApiError(message);

      const lower = message.toLowerCase();
      if (lower.includes('department')) {
        setFieldErrors((prev) => ({ ...prev, department: message }));
      } else if (lower.includes('end date')) {
        setFieldErrors((prev) => ({ ...prev, endDate: message }));
      } else if (lower.includes('start date')) {
        setFieldErrors((prev) => ({ ...prev, startDate: message }));
      } else if (lower.includes('name')) {
        setFieldErrors((prev) => ({ ...prev, name: message }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Schedule Examination"
      description="Publish examination dates to coordinate departmental calendars and study-seat priority."
      maxWidth="max-w-xl"
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            loading={submitting}
          >
            {submitting ? 'Scheduling...' : 'Schedule Exam'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        {apiError && (
          <ErrorState title="Could not schedule examination" message={apiError} />
        )}

        <Input
          label="Exam Name"
          placeholder="e.g. Internal Assessment — DBMS"
          value={form.name}
          onChange={handleFieldChange('name')}
          error={fieldErrors.name}
          disabled={submitting}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Department"
            placeholder="Select department"
            options={departments}
            value={form.department}
            onChange={handleFieldChange('department')}
            error={fieldErrors.department}
            disabled={submitting || (isFacultyUser && Boolean(user?.department))}
            required
          />

          <Select
            label="Year (Optional)"
            placeholder="Default (All Years)"
            options={EXAM_YEARS}
            value={form.year}
            onChange={handleFieldChange('year')}
            error={fieldErrors.year}
            disabled={submitting}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Start Date"
            type="date"
            value={form.startDate}
            onChange={handleFieldChange('startDate')}
            error={fieldErrors.startDate}
            disabled={submitting}
            required
          />

          <Input
            label="End Date (Optional)"
            type="date"
            min={form.startDate || undefined}
            value={form.endDate}
            onChange={handleFieldChange('endDate')}
            error={fieldErrors.endDate}
            disabled={submitting}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Time (Optional)"
            placeholder="e.g. 10:00 AM - 01:00 PM"
            value={form.time}
            onChange={handleFieldChange('time')}
            error={fieldErrors.time}
            disabled={submitting}
          />

          <Input
            label="Venue (Optional)"
            placeholder="e.g. Block A — Hall 204"
            value={form.venue}
            onChange={handleFieldChange('venue')}
            error={fieldErrors.venue}
            disabled={submitting}
          />
        </div>

        <Input
          label="Faculty Name (Optional)"
          placeholder="e.g. Dr. Ananya Verma"
          value={form.facultyName}
          onChange={handleFieldChange('facultyName')}
          error={fieldErrors.facultyName}
          disabled={submitting || isFacultyUser}
        />
      </form>
    </Modal>
  );
}
