import { useEffect, useId, useState } from 'react';
import { createStudent } from '../../api/usersApi';
import ErrorState from '../../components/feedback/ErrorState';
import { toast } from '../../components/feedback/Toast';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import { ACADEMIC_DEPARTMENTS, ACADEMIC_YEARS } from '../../constants/library';

const INITIAL_FORM = {
  name: '',
  studentId: '',
  email: '',
  department: '',
  year: '',
  password: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Modal form for creating a new student account via Bearer JWT-authenticated POST /users/students.
 * Preserves form inputs on submission errors and never logs or exposes passwords.
 */
export default function AddStudentModal({
  isOpen = false,
  onClose,
  onSuccess,
}) {
  const formId = useId();
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(INITIAL_FORM);
    setFieldErrors({});
    setApiError('');
  }, [isOpen]);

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
    const studentId = form.studentId.trim();
    const email = form.email.trim().toLowerCase();
    const department = form.department.trim();
    const year = form.year.trim();
    const password = form.password;

    if (!name) {
      errors.name = 'Student name is required.';
    }
    if (!studentId) {
      errors.studentId = 'Student ID is required.';
    }
    if (!email) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(email)) {
      errors.email = 'Enter a valid email address.';
    }
    if (!department) {
      errors.department = 'Please select a department.';
    }
    if (year && !ACADEMIC_YEARS.includes(year)) {
      errors.year = 'Academic year must be 1st Year, 2nd Year, 3rd Year, or 4th Year.';
    }
    if (!password) {
      errors.password = 'Temporary password is required.';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters long.';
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
        studentId: form.studentId.trim(),
        email: form.email.trim().toLowerCase(),
        department: form.department.trim(),
        password: form.password,
      };
      if (form.year.trim()) {
        payload.year = form.year.trim();
      }

      const response = await createStudent(payload);
      const created = response?.data || response;
      setForm(INITIAL_FORM);
      toast.success(
        created?.name
          ? `Student "${created.name}" added to the directory.`
          : 'Student added successfully.'
      );
      await onSuccess?.(created);
      onClose?.();
    } catch (err) {
      const message = err?.message || 'Failed to add student. Please try again.';
      setApiError(message);

      const lower = message.toLowerCase();
      if (lower.includes('email')) {
        setFieldErrors((prev) => ({ ...prev, email: message }));
      } else if (lower.includes('student id')) {
        setFieldErrors((prev) => ({ ...prev, studentId: message }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Add Student"
      description="Create a student account authenticated for SmartLib portal access."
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
            {submitting ? 'Adding Student...' : 'Add Student'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        {apiError && (
          <ErrorState title="Could not create student" message={apiError} />
        )}

        <Input
          label="Student Name"
          placeholder="e.g. Rahul Sharma"
          value={form.name}
          onChange={handleFieldChange('name')}
          error={fieldErrors.name}
          disabled={submitting}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Student ID"
            placeholder="e.g. STU2026001"
            value={form.studentId}
            onChange={handleFieldChange('studentId')}
            error={fieldErrors.studentId}
            disabled={submitting}
            required
          />

          <Input
            label="Email"
            type="email"
            placeholder="student@university.edu"
            value={form.email}
            onChange={handleFieldChange('email')}
            error={fieldErrors.email}
            disabled={submitting}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Department"
            placeholder="Select department"
            options={ACADEMIC_DEPARTMENTS}
            value={form.department}
            onChange={handleFieldChange('department')}
            error={fieldErrors.department}
            disabled={submitting}
            required
          />

          <Select
            label="Year (Optional)"
            placeholder="Default (1st Year)"
            options={ACADEMIC_YEARS}
            value={form.year}
            onChange={handleFieldChange('year')}
            error={fieldErrors.year}
            disabled={submitting}
          />
        </div>

        <Input
          label="Temporary Password"
          type="password"
          autoComplete="new-password"
          placeholder="Minimum 6 characters"
          value={form.password}
          onChange={handleFieldChange('password')}
          error={fieldErrors.password}
          disabled={submitting}
          required
        />
      </form>
    </Modal>
  );
}
