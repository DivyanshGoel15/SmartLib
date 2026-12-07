import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createExam, deleteExam, getExams } from '../../api/examsApi';
import ErrorMessage from '../../components/common/ErrorMessage';
import Loader from '../../components/common/Loader';
import { useAuth } from '../../context/AuthContext';
import '../student-portal/StudentDashboard.css';
import AddExamModal from './AddExamModal';

const DEPARTMENTS = ['CSE', 'ECE', 'Mechanical', 'Civil', 'Management'];
const YEARS = ['All Years', '1st Year', '2nd Year', '3rd Year', '4th Year'];

const FACULTY_STYLES = `
  .sl-faculty-toolbar {
    display: grid;
    grid-template-columns: 2fr 1fr 1fr;
    gap: 12px;
    margin: 22px 0;
  }

  .sl-faculty-toolbar input,
  .sl-faculty-toolbar select,
  .sl-faculty-field input,
  .sl-faculty-field select {
    width: 100%;
    height: 44px;
    padding: 0 13px;
    border: 1px solid var(--border-dark);
    background: #fffdf9;
    color: var(--text-dark);
    outline: none;
    font: 400 13px var(--sans);
  }

  .sl-faculty-toolbar input:focus,
  .sl-faculty-toolbar select:focus,
  .sl-faculty-field input:focus,
  .sl-faculty-field select:focus {
    border-color: var(--brown-light);
    box-shadow: 0 0 0 3px rgba(90, 70, 54, 0.07);
  }

  .sl-faculty-field input:disabled,
  .sl-faculty-field select:disabled {
    background: #f1ede4;
    color: var(--text-muted);
    cursor: not-allowed;
  }

  .sl-faculty-primary-btn {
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

  .sl-faculty-primary-btn:hover:not(:disabled) {
    background: var(--brown);
    transform: translateY(-1px);
  }

  .sl-faculty-primary-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  .sl-faculty-secondary-btn {
    padding: 12px 18px;
    border: 1px solid var(--border-dark);
    background: transparent;
    color: var(--text-dark);
    cursor: pointer;
    font: 500 11px var(--sans);
    transition: border-color 0.2s ease, color 0.2s ease;
  }

  .sl-faculty-secondary-btn:hover:not(:disabled) {
    border-color: var(--brown);
    color: var(--brown);
  }

  .sl-faculty-danger-btn {
    padding: 8px 12px;
    border: 1px solid rgba(141, 61, 50, 0.3);
    background: transparent;
    color: #8d3d32;
    cursor: pointer;
    font: 500 11px var(--sans);
    transition: background 0.2s ease, border-color 0.2s ease;
  }

  .sl-faculty-danger-btn:hover:not(:disabled) {
    background: #f6e7e4;
    border-color: #8d3d32;
  }

  .sl-faculty-danger-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .sl-faculty-alert-stack {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 20px;
  }

  .sl-faculty-success-box {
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

  .sl-faculty-dismiss-btn {
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 11px;
    font-weight: 600;
    text-decoration: underline;
  }

  .sl-faculty-table-wrap {
    width: 100%;
    overflow-x: auto;
  }

  .sl-faculty-table {
    width: 100%;
    min-width: 920px;
    border-collapse: collapse;
  }

  .sl-faculty-table thead tr {
    border-top: 1px solid var(--border-dark);
    border-bottom: 1px solid var(--border-dark);
  }

  .sl-faculty-table th {
    padding: 13px 12px;
    color: var(--brown);
    text-align: left;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 1.5px;
    text-transform: uppercase;
  }

  .sl-faculty-table td {
    padding: 16px 12px;
    border-bottom: 1px solid var(--border-dark);
    color: var(--text-dark);
    font-size: 13px;
    vertical-align: middle;
  }

  .sl-faculty-table tbody tr {
    transition: background 0.15s ease;
  }

  .sl-faculty-table tbody tr:hover {
    background: #f5f1e9;
  }

  .sl-faculty-exam-meta {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .sl-faculty-exam-meta small {
    color: var(--text-muted);
    font-size: 11px;
  }

  .sl-faculty-empty {
    padding: 44px 20px;
    text-align: center;
    color: var(--text-muted);
    font-size: 14px;
    border-top: 1px solid var(--border-dark);
  }

  .sl-faculty-panel-meta {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  .sl-faculty-modal {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(23, 22, 20, 0.55);
  }

  .sl-faculty-modal-card {
    position: relative;
    width: min(560px, 100%);
    max-height: 90vh;
    overflow-y: auto;
    padding: 34px;
    background: var(--cream-light);
    border: 1px solid var(--border-dark);
    box-shadow: 0 25px 80px rgba(23, 22, 20, 0.22);
  }

  .sl-faculty-modal-card h2 {
    font: 400 34px / 1.1 var(--serif);
    margin-bottom: 24px;
  }

  .sl-faculty-modal-close {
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

  .sl-faculty-modal-close:hover {
    color: var(--brown);
  }

  .sl-faculty-field {
    margin-bottom: 16px;
  }

  .sl-faculty-field label {
    display: block;
    margin-bottom: 7px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-dark);
  }

  .sl-faculty-two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }

  .sl-faculty-modal-error {
    margin-bottom: 16px;
  }

  .sl-faculty-modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 8px;
  }

  @media (max-width: 780px) {
    .sl-faculty-toolbar,
    .sl-faculty-two-col {
      grid-template-columns: 1fr;
    }

    .sl-faculty-modal-card {
      padding: 24px;
    }
  }
`;

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
  const date = parseDate(value);
  return date
    ? date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—';
}

function getExamStatus(exam) {
  const start = parseDate(exam?.startDate);
  const end = parseDate(exam?.endDate || exam?.startDate);
  if (!start || !end) return { label: 'SCHEDULED', badgeClass: 'normal' };

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startDay = new Date(start);
  startDay.setHours(0, 0, 0, 0);
  const endDay = new Date(end);
  endDay.setHours(23, 59, 59, 999);

  if (today >= startDay && today <= endDay) {
    return { label: 'ACTIVE', badgeClass: 'active' };
  }
  if (today < startDay) {
    return { label: 'UPCOMING', badgeClass: 'normal' };
  }
  return { label: 'FINISHED', badgeClass: 'offline' };
}

export default function FacultyPortalPage() {
  const { user, role } = useAuth();
  const isFacultyUser = String(role || '').toLowerCase() === 'faculty';

  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const [department, setDepartment] = useState(() =>
    isFacultyUser && user?.department ? user.department : ''
  );
  const [year, setYear] = useState('');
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

  const fetchExams = useCallback(
    async ({ dept = department, yr = year, term = debouncedSearch } = {}) => {
      const requestId = ++requestCounterRef.current;
      setLoading(true);
      setFetchError('');

      try {
        const res = await getExams({
          department: dept,
          year: yr,
          search: term,
        });
        if (requestId !== requestCounterRef.current) return;
        setExams(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        if (requestId !== requestCounterRef.current) return;
        setFetchError(err?.message || 'Unable to load examination schedules.');
      } finally {
        if (requestId === requestCounterRef.current) {
          setLoading(false);
        }
      }
    },
    [department, year, debouncedSearch]
  );

  useEffect(() => {
    fetchExams({ dept: department, yr: year, term: debouncedSearch });
  }, [department, year, debouncedSearch, fetchExams]);

  const handleExamScheduled = async (created) => {
    setActionError('');
    setActionSuccess(
      created?.name
        ? `Examination "${created.name}" scheduled successfully.`
        : 'Examination scheduled successfully.'
    );
    await fetchExams({ dept: department, yr: year, term: debouncedSearch });
  };

  const handleDeleteExam = async (exam) => {
    const id = exam?._id || exam?.id || exam?.customId;
    if (!id) return;

    const label = exam?.name || 'this examination';
    if (!window.confirm(`Delete examination "${label}"?`)) {
      return;
    }

    setActionError('');
    setActionSuccess('');
    setDeletingId(id);

    try {
      await deleteExam(id);
      setActionSuccess(`Examination "${label}" deleted successfully.`);
      await fetchExams({ dept: department, yr: year, term: debouncedSearch });
    } catch (err) {
      setActionError(
        err?.message || `Unable to delete examination "${label}".`
      );
    } finally {
      setDeletingId(null);
    }
  };

  const departments = useMemo(() => {
    if (user?.department && !DEPARTMENTS.includes(user.department)) {
      return [...DEPARTMENTS, user.department];
    }
    return DEPARTMENTS;
  }, [user?.department]);

  const { activeCount, upcomingCount } = useMemo(() => {
    let active = 0;
    let upcoming = 0;
    for (const exam of exams) {
      const status = getExamStatus(exam).label;
      if (status === 'ACTIVE') active += 1;
      else if (status === 'UPCOMING') upcoming += 1;
    }
    return { activeCount: active, upcomingCount: upcoming };
  }, [exams]);

  const displayName = user?.name || 'Faculty';
  const firstName = displayName.split(' ')[0] || 'Faculty';
  const initial = displayName.charAt(0).toUpperCase() || 'F';
  const hasActiveFilters = Boolean(department || year || debouncedSearch);

  return (
    <div className="sl-dashboard">
      <style>{FACULTY_STYLES}</style>

      <section className="sl-welcome">
        <div>
          <p className="sl-eyebrow">FACULTY WORKSPACE</p>
          <h1>
            Good to see you, <span>{firstName}</span>.
          </h1>
          <p className="sl-welcome-text">
            Schedule examinations, coordinate academic priority windows, and keep
            departmental exam calendars up to date.
          </p>
        </div>

        <div className="sl-profile-chip">
          <span className="sl-profile-initial">{initial}</span>
          <div>
            <strong>{displayName}</strong>
            <small>{user?.department || 'All Departments'}</small>
          </div>
        </div>
      </section>

      <section className="sl-stats-grid" aria-label="Exam schedule summary">
        <article className="sl-stat-card">
          <span className="sl-stat-label">ACTIVE EXAMS</span>
          <strong className="sl-stat-value">{activeCount}</strong>
          <small className="sl-stat-sub">Currently running today</small>
        </article>

        <article className="sl-stat-card">
          <span className="sl-stat-label">UPCOMING EXAMS</span>
          <strong className="sl-stat-value">{upcomingCount}</strong>
          <small className="sl-stat-sub">Scheduled ahead</small>
        </article>

        <article className="sl-stat-card">
          <span className="sl-stat-label">TOTAL SCHEDULED</span>
          <strong className="sl-stat-value">{exams.length}</strong>
          <small className="sl-stat-sub">
            {hasActiveFilters ? 'Matching current filters' : 'All recorded exams'}
          </small>
        </article>
      </section>

      <section className="sl-panel" aria-labelledby="exam-schedule-heading">
        <div className="sl-panel-heading">
          <div>
            <p className="sl-eyebrow">EXAMINATION SCHEDULE</p>
            <h2 id="exam-schedule-heading">Scheduled exams</h2>
          </div>

          <div className="sl-faculty-panel-meta">
            <span className="sl-status-badge normal">
              {loading ? 'SYNCING' : `${exams.length} EXAMS`}
            </span>
            <button
              type="button"
              className="sl-faculty-primary-btn"
              onClick={() => {
                setActionError('');
                setIsAddModalOpen(true);
              }}
            >
              + Schedule Exam
            </button>
          </div>
        </div>

        <div className="sl-faculty-toolbar">
          <input
            type="search"
            aria-label="Search examinations"
            placeholder="Search exam, venue, faculty or department..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            aria-label="Filter by department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            <option value="">All academic years</option>
            {YEARS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>

        {(fetchError || actionError || actionSuccess) && (
          <div className="sl-faculty-alert-stack">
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
              <div className="sl-faculty-success-box" role="status">
                <span>{actionSuccess}</span>
                <button
                  type="button"
                  className="sl-faculty-dismiss-btn"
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
                  fetchExams({
                    dept: department,
                    yr: year,
                    term: debouncedSearch,
                  })
                }
              />
            )}
          </div>
        )}

        {loading && exams.length === 0 ? (
          <Loader message="Loading examination schedule..." />
        ) : !loading && exams.length === 0 ? (
          <div className="sl-faculty-empty" role="status">
            {hasActiveFilters
              ? 'No examinations matched the selected department, year, or search query.'
              : 'No examinations have been scheduled yet.'}
          </div>
        ) : (
          <div className="sl-faculty-table-wrap">
            <table className="sl-faculty-table">
              <thead>
                <tr>
                  <th>Exam</th>
                  <th>Department</th>
                  <th>Year</th>
                  <th>Date Range</th>
                  <th>Time</th>
                  <th>Venue</th>
                  <th>Faculty</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {exams.map((exam) => {
                  const examId = exam._id || exam.id || exam.customId;
                  const isDeleting = Boolean(deletingId && deletingId === examId);
                  const status = getExamStatus(exam);
                  const facultyLabel =
                    exam.facultyName || exam.createdByFaculty || '—';

                  return (
                    <tr key={examId || `${exam.name}-${exam.startDate}`}>
                      <td>
                        <div className="sl-faculty-exam-meta">
                          <strong>{exam.name}</strong>
                          <small>
                            <span
                              className={`sl-status-badge ${status.badgeClass}`}
                            >
                              {status.label}
                            </span>
                          </small>
                        </div>
                      </td>
                      <td>{exam.department || '—'}</td>
                      <td>{exam.year || 'All Years'}</td>
                      <td>
                        {formatDate(exam.startDate)} —{' '}
                        {formatDate(exam.endDate || exam.startDate)}
                      </td>
                      <td>{exam.time || '—'}</td>
                      <td>{exam.venue || '—'}</td>
                      <td>{facultyLabel}</td>
                      <td>
                        <button
                          type="button"
                          className="sl-faculty-danger-btn"
                          disabled={isDeleting}
                          onClick={() => handleDeleteExam(exam)}
                        >
                          {isDeleting ? 'Deleting...' : 'Delete'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="sl-notice">
        <span>SMARTLIB / EXAM PRIORITY</span>
        <p>
          Active and upcoming examination dates automatically boost study-seat
          waiting queue priority for eligible students in the matching
          department and academic year.
        </p>
      </section>

      <AddExamModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={handleExamScheduled}
        onCreateExam={createExam}
      />
    </div>
  );
}
