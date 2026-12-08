import { useCallback, useEffect, useRef, useState } from 'react';
import { createStudent, deleteStudent, getStudents } from '../../api/usersApi';
import ErrorMessage from '../../components/common/ErrorMessage';
import { ACADEMIC_DEPARTMENTS } from '../../constants/library';
import { useAuth } from '../../context/AuthContext';
import '../student-portal/StudentDashboard.css';
import AddStudentModal from './AddStudentModal';
import StudentDirectory from './StudentDirectory';

const DEPARTMENTS = ACADEMIC_DEPARTMENTS;

const ADMIN_STYLES = `
  .sl-admin-toolbar {
    display: grid;
    grid-template-columns: 2fr 1fr;
    gap: 12px;
    margin: 22px 0;
  }

  .sl-admin-toolbar input,
  .sl-admin-toolbar select,
  .sl-admin-field input,
  .sl-admin-field select {
    width: 100%;
    height: 44px;
    padding: 0 13px;
    border: 1px solid var(--border-dark);
    background: #fffdf9;
    color: var(--text-dark);
    outline: none;
    font: 400 13px var(--sans);
  }

  .sl-admin-toolbar input:focus,
  .sl-admin-toolbar select:focus,
  .sl-admin-field input:focus,
  .sl-admin-field select:focus {
    border-color: var(--brown-light);
    box-shadow: 0 0 0 3px rgba(90, 70, 54, 0.07);
  }

  .sl-admin-primary-btn {
    padding: 12px 20px;
    border: 0;
    background: var(--charcoal);
    color: var(--cream);
    cursor: pointer;
    font: 600 11px var(--sans);
    letter-spacing: 0.4px;
    white-space: nowrap;
    transition: background 0.2s ease, transform 0.2s ease;
  }

  .sl-admin-primary-btn:hover:not(:disabled) {
    background: var(--brown);
    transform: translateY(-1px);
  }

  .sl-admin-primary-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  .sl-admin-secondary-btn {
    padding: 12px 18px;
    border: 1px solid var(--border-dark);
    background: transparent;
    color: var(--text-dark);
    cursor: pointer;
    font: 500 11px var(--sans);
    transition: border-color 0.2s ease, color 0.2s ease;
  }

  .sl-admin-secondary-btn:hover:not(:disabled) {
    border-color: var(--brown);
    color: var(--brown);
  }

  .sl-admin-danger-btn {
    padding: 8px 12px;
    border: 1px solid rgba(141, 61, 50, 0.3);
    background: transparent;
    color: #8d3d32;
    cursor: pointer;
    font: 500 11px var(--sans);
    transition: background 0.2s ease, border-color 0.2s ease;
  }

  .sl-admin-danger-btn:hover:not(:disabled) {
    background: #f6e7e4;
    border-color: #8d3d32;
  }

  .sl-admin-danger-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .sl-admin-alert-stack {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 20px;
  }

  .sl-admin-success-box {
    padding: 13px 16px;
    background: #e8ece4;
    color: #3f5d3f;
    border-left: 3px solid #506047;
    font-size: 13px;
    line-height: 1.5;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .sl-admin-dismiss-btn {
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 11px;
    font-weight: 600;
    text-decoration: underline;
  }

  .sl-admin-table-wrap {
    width: 100%;
    overflow-x: auto;
  }

  .sl-admin-table {
    width: 100%;
    min-width: 780px;
    border-collapse: collapse;
  }

  .sl-admin-table thead tr {
    border-top: 1px solid var(--border-dark);
    border-bottom: 1px solid var(--border-dark);
  }

  .sl-admin-table th {
    padding: 13px 12px;
    color: var(--brown);
    text-align: left;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 1.5px;
    text-transform: uppercase;
  }

  .sl-admin-table td {
    padding: 16px 12px;
    border-bottom: 1px solid var(--border-dark);
    color: var(--text-dark);
    font-size: 13px;
    vertical-align: middle;
  }

  .sl-admin-table tbody tr {
    transition: background 0.15s ease;
  }

  .sl-admin-table tbody tr:hover {
    background: #f5f1e9;
  }

  .sl-admin-id-pill {
    display: inline-block;
    padding: 4px 9px;
    background: #efeae0;
    color: var(--brown);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.4px;
  }

  .sl-admin-empty {
    padding: 44px 20px;
    text-align: center;
    color: var(--text-muted);
    font-size: 14px;
    border-top: 1px solid var(--border-dark);
  }

  .sl-admin-panel-meta {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  .sl-admin-modal {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(23, 22, 20, 0.55);
  }

  .sl-admin-modal-card {
    position: relative;
    width: min(540px, 100%);
    max-height: 90vh;
    overflow-y: auto;
    padding: 34px;
    background: var(--cream-light);
    border: 1px solid var(--border-dark);
    box-shadow: 0 25px 80px rgba(23, 22, 20, 0.22);
  }

  .sl-admin-modal-card h2 {
    font: 400 34px / 1.1 var(--serif);
    margin-bottom: 24px;
  }

  .sl-admin-modal-close {
    position: absolute;
    top: 14px;
    right: 18px;
    border: 0;
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
    font-size: 26px;
    line-height: 1;
  }

  .sl-admin-modal-close:hover {
    color: var(--brown);
  }

  .sl-admin-field {
    margin-bottom: 16px;
  }

  .sl-admin-field label {
    display: block;
    margin-bottom: 7px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-dark);
  }

  .sl-admin-two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }

  .sl-admin-modal-error {
    margin-bottom: 16px;
  }

  .sl-admin-modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 8px;
  }

  @media (max-width: 720px) {
    .sl-admin-toolbar,
    .sl-admin-two-col {
      grid-template-columns: 1fr;
    }

    .sl-admin-modal-card {
      padding: 24px;
    }
  }
`;

export default function AdminDashboardPage() {
  const { user } = useAuth();

  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const requestCounterRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 250);

    return () => clearTimeout(timer);
  }, [search]);

  const fetchStudents = useCallback(
    async ({ dept = department, term = debouncedSearch } = {}) => {
      const requestId = ++requestCounterRef.current;
      setLoading(true);
      setFetchError('');

      try {
        const res = await getStudents({ department: dept, search: term });
        if (requestId !== requestCounterRef.current) return;
        setStudents(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        if (requestId !== requestCounterRef.current) return;
        setFetchError(err?.message || 'Unable to load students.');
      } finally {
        if (requestId === requestCounterRef.current) {
          setLoading(false);
        }
      }
    },
    [department, debouncedSearch]
  );

  useEffect(() => {
    fetchStudents({ dept: department, term: debouncedSearch });
  }, [department, debouncedSearch, fetchStudents]);

  const handleStudentAdded = async (created) => {
    setActionError('');
    setActionSuccess(
      created?.name
        ? `Student "${created.name}" added successfully.`
        : 'Student added successfully.'
    );
    await fetchStudents({ dept: department, term: debouncedSearch });
  };

  const handleDeleteStudent = async (student) => {
    const id = student?._id || student?.id || student?.studentId;
    if (!id) return;

    const label = student?.name || student?.studentId || 'this student';
    if (!window.confirm(`Delete student "${label}"?`)) {
      return;
    }

    setActionError('');
    setActionSuccess('');
    setDeletingId(id);

    try {
      await deleteStudent(id);
      setActionSuccess(`Student "${label}" deleted successfully.`);
      await fetchStudents({ dept: department, term: debouncedSearch });
    } catch (err) {
      setActionError(
        err?.message || `Unable to delete student "${label}".`
      );
    } finally {
      setDeletingId(null);
    }
  };

  const displayName = user?.name || 'Library Staff';
  const initial = displayName.charAt(0).toUpperCase() || 'A';
  const departmentCount = new Set(
    students.map((item) => item.department).filter(Boolean)
  ).size;
  const hasActiveFilters = Boolean(department || debouncedSearch);

  return (
    <div className="sl-dashboard">
      <style>{ADMIN_STYLES}</style>

      <section className="sl-welcome">
        <div>
          <p className="sl-eyebrow">LIBRARY ADMINISTRATION</p>
          <h1>
            Student <span>directory</span>.
          </h1>
          <p className="sl-welcome-text">
            Manage registered student accounts, filter records across
            departments, and keep library access accurate.
          </p>
        </div>

        <div className="sl-profile-chip">
          <span className="sl-profile-initial">{initial}</span>
          <div>
            <strong>{displayName}</strong>
            <small>{user?.email || 'Administrator'}</small>
          </div>
        </div>
      </section>

      <section className="sl-stats-grid" aria-label="Admin summary">
        <article className="sl-stat-card">
          <span className="sl-stat-label">STUDENTS SHOWN</span>
          <strong className="sl-stat-value">{students.length}</strong>
          <small className="sl-stat-sub">
            {hasActiveFilters ? 'Filtered student records' : 'Registered students'}
          </small>
        </article>

        <article className="sl-stat-card">
          <span className="sl-stat-label">DEPARTMENTS</span>
          <strong className="sl-stat-value">{departmentCount}</strong>
          <small className="sl-stat-sub">Represented in current list</small>
        </article>

        <article className="sl-stat-card">
          <span className="sl-stat-label">AUTHENTICATION</span>
          <strong className="sl-stat-value">JWT</strong>
          <small className="sl-stat-sub">Role-verified admin session</small>
        </article>
      </section>

      <section className="sl-panel" aria-labelledby="student-management-heading">
        <div className="sl-panel-heading">
          <div>
            <p className="sl-eyebrow">STUDENT MANAGEMENT</p>
            <h2 id="student-management-heading">Students</h2>
          </div>

          <div className="sl-admin-panel-meta">
            <span className="sl-status-badge normal">
              {loading ? 'SYNCING' : `${students.length} RECORDS`}
            </span>
            <button
              type="button"
              className="sl-admin-primary-btn"
              onClick={() => {
                setActionError('');
                setIsAddModalOpen(true);
              }}
            >
              + Add Student
            </button>
          </div>
        </div>

        <div className="sl-admin-toolbar">
          <input
            type="search"
            aria-label="Search students"
            placeholder="Search student, ID, email or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            aria-label="Filter by department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">All departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>

        {(fetchError || actionError || actionSuccess) && (
          <div className="sl-admin-alert-stack">
            {actionError && (
              <div className="sl-error-box" role="alert">
                <span>{actionError}</span>
                <button
                  type="button"
                  className="sl-retry-btn"
                  onClick={() => setActionError('')}
                >
                  Dismiss
                </button>
              </div>
            )}

            {actionSuccess && (
              <div className="sl-admin-success-box" role="status">
                <span>{actionSuccess}</span>
                <button
                  type="button"
                  className="sl-admin-dismiss-btn"
                  onClick={() => setActionSuccess('')}
                >
                  Dismiss
                </button>
              </div>
            )}

            {fetchError && (
              <ErrorMessage
                message={fetchError}
                onRetry={() =>
                  fetchStudents({ dept: department, term: debouncedSearch })
                }
              />
            )}
          </div>
        )}

        <StudentDirectory
          students={students}
          loading={loading}
          deletingId={deletingId}
          onDelete={handleDeleteStudent}
          hasActiveFilters={hasActiveFilters}
        />
      </section>

      <section className="sl-notice">
        <span>SMARTLIB / ADMIN ACCESS</span>
        <p>
          Students with active library reservations cannot be deleted until
          their active reservations are returned or cancelled.
        </p>
      </section>

      <AddStudentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={handleStudentAdded}
        onCreateStudent={createStudent}
      />
    </div>
  );
}
