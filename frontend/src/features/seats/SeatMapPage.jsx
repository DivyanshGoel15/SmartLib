import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getExamsByDepartment } from '../../api/examsApi';
import {
  getSeats,
  joinSeatQueue,
  leaveSeatQueue,
  occupySeat,
  releaseSeat,
} from '../../api/seatsApi';
import ErrorMessage from '../../components/common/ErrorMessage';
import { ACADEMIC_DEPARTMENTS } from '../../constants/library';
import { useAuth } from '../../context/AuthContext';
import '../student-portal/StudentDashboard.css';
import PriorityQueuePanel from './PriorityQueuePanel';
import SeatGrid from './SeatGrid';

const DEPARTMENTS = ACADEMIC_DEPARTMENTS;

const SEAT_STYLES = `
  .sl-seats-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    flex-wrap: wrap;
    margin-bottom: 20px;
  }

  .sl-seats-filter-group {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  .sl-seats-toolbar select,
  .sl-seat-field input,
  .sl-seat-field select {
    height: 44px;
    padding: 0 13px;
    border: 1px solid var(--border-dark);
    background: #fffdf9;
    color: var(--text-dark);
    outline: none;
    font: 400 13px var(--sans);
  }

  .sl-seats-toolbar select {
    min-width: 210px;
  }

  .sl-seat-field input,
  .sl-seat-field select {
    width: 100%;
  }

  .sl-seats-toolbar select:focus,
  .sl-seat-field input:focus,
  .sl-seat-field select:focus {
    border-color: var(--brown-light);
    box-shadow: 0 0 0 3px rgba(90, 70, 54, 0.07);
  }

  .sl-seat-field input:disabled,
  .sl-seat-field select:disabled {
    background: #f1ede4;
    color: var(--text-muted);
    cursor: not-allowed;
  }

  .sl-seats-refresh-btn {
    padding: 11px 18px;
    border: 1px solid var(--border-dark);
    background: var(--cream-light);
    color: var(--text-dark);
    cursor: pointer;
    font: 600 11px var(--sans);
    letter-spacing: 0.4px;
    transition: border-color 0.2s ease, background 0.2s ease;
  }

  .sl-seats-refresh-btn:hover:not(:disabled) {
    border-color: var(--brown);
    background: #f5f1e9;
  }

  .sl-seats-refresh-btn:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  .sl-seats-workspace {
    display: grid;
    grid-template-columns: 1.35fr 0.95fr;
    gap: 18px;
    align-items: start;
  }

  .sl-seats-groups {
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding-top: 20px;
  }

  .sl-seats-dept-header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 12px;
  }

  .sl-seats-dept-header h3 {
    font: 400 22px var(--serif);
    color: var(--charcoal);
  }

  .sl-seats-dept-header span {
    font-size: 11px;
    color: var(--text-muted);
    letter-spacing: 0.5px;
  }

  .sl-seat-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
    gap: 12px;
  }

  .sl-seat-card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 15px;
    border: 1px solid var(--border-dark);
    background: #fffdf9;
    text-align: left;
    cursor: pointer;
    transition: transform 0.15s ease, border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .sl-seat-card:hover {
    transform: translateY(-2px);
    border-color: var(--brown);
  }

  .sl-seat-card.available {
    border-left: 3px solid #506047;
  }

  .sl-seat-card.occupied {
    border-left: 3px solid #9b4d42;
    background: #fbf6f4;
  }

  .sl-seat-card.reserved {
    border-left: 3px solid #8c6a3e;
  }

  .sl-seat-card.selected {
    border-color: var(--charcoal);
    box-shadow: 0 0 0 2px var(--charcoal);
  }

  .sl-seat-card-top {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .sl-seat-code {
    font-size: 14px;
    font-weight: 600;
    color: var(--charcoal);
  }

  .sl-seat-status {
    padding: 3px 7px;
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 1px;
  }

  .sl-seat-status.available {
    background: #e8ece4;
    color: #506047;
  }

  .sl-seat-status.occupied {
    background: #f6e7e4;
    color: #8d3d32;
  }

  .sl-seat-status.reserved {
    background: #eee4d7;
    color: #76583d;
  }

  .sl-seat-dept {
    font-size: 11px;
    color: var(--text-muted);
  }

  .sl-seat-card-footer {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-top: auto;
    padding-top: 6px;
    border-top: 1px solid rgba(23, 22, 20, 0.08);
    font-size: 11px;
  }

  .sl-seat-occupant {
    color: var(--text-dark);
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sl-seat-open-label {
    color: #506047;
    font-weight: 500;
  }

  .sl-seat-queue-badge {
    padding: 2px 7px;
    background: #eee4d7;
    color: #76583d;
    font-size: 10px;
    font-weight: 600;
    white-space: nowrap;
  }

  .sl-seats-empty {
    padding: 44px 20px;
    text-align: center;
    color: var(--text-muted);
    font-size: 14px;
  }

  .sl-seat-side-panel {
    position: sticky;
    top: 96px;
  }

  .sl-seat-panel-hint {
    margin-top: 18px;
    color: var(--text-muted);
    font-size: 13px;
    line-height: 1.65;
  }

  .sl-seat-inline-error {
    margin-top: 16px;
  }

  .sl-seat-action-form {
    margin-top: 18px;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .sl-seat-field label {
    display: block;
    margin-bottom: 6px;
    font-size: 11px;
    font-weight: 600;
    color: var(--text-dark);
  }

  .sl-seat-two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .sl-seat-checkbox-row {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 11px 12px;
    border: 1px solid var(--border-dark);
    background: #fffdf9;
    font-size: 12px;
    line-height: 1.45;
    cursor: pointer;
  }

  .sl-seat-checkbox-row input {
    margin-top: 2px;
    accent-color: var(--brown);
  }

  .sl-seat-primary-btn {
    width: 100%;
    padding: 13px 18px;
    border: 0;
    background: var(--charcoal);
    color: var(--cream);
    cursor: pointer;
    font: 600 11px var(--sans);
    letter-spacing: 0.4px;
    transition: background 0.2s ease;
  }

  .sl-seat-primary-btn:hover:not(:disabled) {
    background: var(--brown);
  }

  .sl-seat-primary-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .sl-seat-danger-btn {
    padding: 10px 16px;
    border: 1px solid rgba(141, 61, 50, 0.35);
    background: transparent;
    color: #8d3d32;
    cursor: pointer;
    font: 600 11px var(--sans);
    transition: background 0.2s ease, border-color 0.2s ease;
  }

  .sl-seat-danger-btn:hover:not(:disabled) {
    background: #f6e7e4;
    border-color: #8d3d32;
  }

  .sl-seat-danger-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .sl-seat-occupied-stack {
    display: flex;
    flex-direction: column;
    gap: 20px;
    margin-top: 18px;
  }

  .sl-seat-occupant-box {
    padding: 16px;
    background: #fffdf9;
    border: 1px solid var(--border-dark);
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .sl-seat-occupant-box .sl-eyebrow {
    margin-bottom: 4px;
  }

  .sl-seat-occupant-box strong {
    font-size: 16px;
    color: var(--charcoal);
  }

  .sl-seat-occupant-box small {
    font-size: 12px;
    color: var(--text-muted);
  }

  .sl-seat-release-wrap {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid var(--border-dark);
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .sl-seat-autoassign-note {
    font-size: 12px;
    line-height: 1.5;
    color: #76583d;
    background: #eee4d7;
    padding: 9px 11px;
  }

  .sl-seat-subheader {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .sl-seat-subheader .sl-eyebrow {
    margin-bottom: 0;
  }

  .sl-seat-subheader small {
    font-size: 11px;
    color: var(--text-muted);
  }

  .sl-seat-score-pill {
    padding: 4px 9px;
    background: #efeae0;
    color: var(--brown);
    font-size: 11px;
    font-weight: 600;
  }

  .sl-seat-waitlist-section {
    padding-top: 16px;
    border-top: 1px solid var(--border-dark);
  }

  .sl-seat-waitlist {
    list-style: none;
    margin-top: 12px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .sl-seat-waitlist-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px;
    border: 1px solid var(--border-dark);
    background: #fffdf9;
  }

  .sl-seat-waitlist-info {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .sl-seat-waitlist-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
  }

  .sl-seat-rank {
    font-family: var(--serif);
    font-size: 15px;
    color: var(--brown);
  }

  .sl-seat-waitlist-badges {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .sl-seat-meta-pill {
    padding: 3px 7px;
    background: #f1ede4;
    color: var(--text-muted);
    font-size: 10px;
    font-weight: 600;
  }

  .sl-seat-meta-pill.exam {
    background: #eee4d7;
    color: #76583d;
  }

  .sl-seat-meta-pill.score {
    background: #e8ece4;
    color: #506047;
  }

  .sl-seat-leave-btn {
    padding: 6px 10px;
    border: 1px solid rgba(141, 61, 50, 0.3);
    background: transparent;
    color: #8d3d32;
    cursor: pointer;
    font: 600 10px var(--sans);
    white-space: nowrap;
  }

  .sl-seat-leave-btn:hover:not(:disabled) {
    background: #f6e7e4;
    border-color: #8d3d32;
  }

  .sl-seat-alert-stack {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 20px;
  }

  .sl-seat-success-box {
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

  .sl-seat-dismiss-btn {
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
    font-size: 11px;
    font-weight: 600;
    text-decoration: underline;
  }

  @media (max-width: 980px) {
    .sl-seats-workspace {
      grid-template-columns: 1fr;
    }

    .sl-seat-side-panel {
      position: static;
    }
  }

  @media (max-width: 560px) {
    .sl-seat-two-col {
      grid-template-columns: 1fr;
    }
  }
`;

function hasUpcomingOrActiveExam(exams) {
  if (!Array.isArray(exams) || exams.length === 0) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return exams.some((exam) => {
    const end = new Date(exam.endDate || exam.startDate);
    if (Number.isNaN(end.getTime())) return false;
    return end >= today;
  });
}

export default function SeatMapPage() {
  const { user, role } = useAuth();
  const isStudent = role === 'student';

  const [department, setDepartment] = useState(() =>
    isStudent && user?.department ? user.department : ''
  );
  const [seats, setSeats] = useState([]);
  const [selectedSeatCode, setSelectedSeatCode] = useState('');
  const [hasUpcomingExam, setHasUpcomingExam] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const requestCounterRef = useRef(0);

  const departments = useMemo(() => {
    if (user?.department && !DEPARTMENTS.includes(user.department)) {
      return [...DEPARTMENTS, user.department];
    }
    return DEPARTMENTS;
  }, [user?.department]);

  const loadSeats = useCallback(
    async (deptFilter = department) => {
      const requestId = ++requestCounterRef.current;
      setLoading(true);
      setFetchError('');

      try {
        const list = await getSeats(deptFilter);
        if (requestId !== requestCounterRef.current) return;
        const normalized = Array.isArray(list) ? list : [];
        setSeats(normalized);

        setSelectedSeatCode((prev) => {
          if (prev && normalized.some((s) => s.seatCode === prev)) {
            return prev;
          }
          const userIds = [user?.id, user?._id, user?.studentId]
            .filter(Boolean)
            .map(String);
          const ownOrQueued = normalized.find(
            (s) =>
              userIds.includes(String(s.currentOccupant?.studentId || '')) ||
              (s.waitingQueue || []).some((q) =>
                userIds.includes(String(q.studentId))
              )
          );
          return ownOrQueued ? ownOrQueued.seatCode : prev;
        });
      } catch (err) {
        if (requestId !== requestCounterRef.current) return;
        setFetchError(err?.message || 'Unable to load study seats.');
      } finally {
        if (requestId === requestCounterRef.current) {
          setLoading(false);
        }
      }
    },
    [department, user?.id, user?._id, user?.studentId]
  );

  const detectUpcomingExams = useCallback(async () => {
    const targetDept = user?.department;
    if (!targetDept) {
      setHasUpcomingExam(false);
      return;
    }

    try {
      const res = await getExamsByDepartment(targetDept, user?.year || '');
      const list = Array.isArray(res?.data) ? res.data : [];
      setHasUpcomingExam(hasUpcomingOrActiveExam(list));
    } catch {
      setHasUpcomingExam(false);
    }
  }, [user?.department, user?.year]);

  useEffect(() => {
    loadSeats(department);
  }, [department, loadSeats]);

  useEffect(() => {
    detectUpcomingExams();
  }, [detectUpcomingExams]);

  const selectedSeat = useMemo(
    () => seats.find((seat) => seat.seatCode === selectedSeatCode) || null,
    [seats, selectedSeatCode]
  );

  const stats = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let waiting = 0;

    for (const seat of seats) {
      if (String(seat.status || '').toLowerCase() === 'available') {
        available += 1;
      } else {
        occupied += 1;
      }
      waiting += Array.isArray(seat.waitingQueue) ? seat.waitingQueue.length : 0;
    }

    return { available, occupied, waiting };
  }, [seats]);

  const runSeatAction = async (actionFn) => {
    setActionError('');
    setActionSuccess('');
    setSubmitting(true);

    try {
      const result = await actionFn();
      await loadSeats(department);
      if (result?.message) {
        setActionSuccess(result.message);
      }
    } catch (err) {
      setActionError(err?.message || 'Seat operation failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOccupy = (seatCode, payload) =>
    runSeatAction(() => occupySeat(seatCode, payload));

  const handleRelease = (seatCode) =>
    runSeatAction(() => releaseSeat(seatCode));

  const handleJoinQueue = (seatCode, payload) =>
    runSeatAction(() => joinSeatQueue(seatCode, payload));

  const handleLeaveQueue = (seatCode, studentId) =>
    runSeatAction(() => leaveSeatQueue(seatCode, studentId));

  return (
    <div className="sl-dashboard">
      <style>{SEAT_STYLES}</style>

      <section className="sl-welcome">
        <div>
          <p className="sl-eyebrow">STUDY SEATS & PRIORITY QUEUE</p>
          <h1>
            Library <span>seat map</span>.
          </h1>
          <p className="sl-welcome-text">
            Reserve an available study seat or join an occupied seat&apos;s
            priority queue ranked by exam urgency, academic year, and arrival
            time.
          </p>
        </div>

        <div className="sl-profile-chip">
          <span className="sl-profile-initial">
            {(user?.name || 'U').charAt(0).toUpperCase()}
          </span>
          <div>
            <strong>{user?.name || 'SmartLib User'}</strong>
            <small>
              {user?.department || 'All Departments'}
              {user?.year ? ` · ${user.year}` : ''}
            </small>
          </div>
        </div>
      </section>

      <section className="sl-stats-grid" aria-label="Seat availability summary">
        <article className="sl-stat-card">
          <span className="sl-stat-label">AVAILABLE SEATS</span>
          <strong className="sl-stat-value">{stats.available}</strong>
          <small className="sl-stat-sub">Ready for immediate occupancy</small>
        </article>

        <article className="sl-stat-card">
          <span className="sl-stat-label">OCCUPIED SEATS</span>
          <strong className="sl-stat-value">{stats.occupied}</strong>
          <small className="sl-stat-sub">Accepting priority queue entries</small>
        </article>

        <article className="sl-stat-card">
          <span className="sl-stat-label">STUDENTS WAITING</span>
          <strong className="sl-stat-value">{stats.waiting}</strong>
          <small className="sl-stat-sub">
            {hasUpcomingExam
              ? 'Exam priority active (+100 pts)'
              : 'Standard priority active'}
          </small>
        </article>
      </section>

      <div className="sl-seats-toolbar">
        <div className="sl-seats-filter-group">
          <select
            aria-label="Filter seats by department"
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

          <span className="sl-status-badge normal">
            {loading ? 'SYNCING' : `${seats.length} SEATS`}
          </span>
        </div>

        <button
          type="button"
          className="sl-seats-refresh-btn"
          disabled={loading}
          onClick={() => {
            loadSeats(department);
            detectUpcomingExams();
          }}
        >
          {loading ? 'Refreshing...' : 'Refresh Seats'}
        </button>
      </div>

      {(fetchError || actionError || actionSuccess) && (
        <div className="sl-seat-alert-stack">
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
            <div className="sl-seat-success-box" role="status">
              <span>{actionSuccess}</span>
              <button
                type="button"
                className="sl-seat-dismiss-btn"
                onClick={() => setActionSuccess('')}
              >
                Dismiss
              </button>
            </div>
          )}

          {fetchError && (
            <ErrorMessage
              message={fetchError}
              onRetry={() => loadSeats(department)}
            />
          )}
        </div>
      )}

      <div className="sl-seats-workspace">
        <section className="sl-panel" aria-labelledby="seat-grid-heading">
          <div className="sl-panel-heading">
            <div>
              <p className="sl-eyebrow">READING ROOMS</p>
              <h2 id="seat-grid-heading">Interactive seat grid</h2>
            </div>
            <span className="sl-status-badge normal">
              {selectedSeatCode ? `SELECTED: ${selectedSeatCode}` : 'NONE SELECTED'}
            </span>
          </div>

          <SeatGrid
            seats={seats}
            selectedSeatCode={selectedSeatCode}
            loading={loading}
            onSelectSeat={(seat) => {
              setActionError('');
              setSelectedSeatCode(seat.seatCode);
            }}
          />
        </section>

        <PriorityQueuePanel
          seat={selectedSeat}
          hasUpcomingExam={hasUpcomingExam}
          submitting={submitting}
          onOccupy={handleOccupy}
          onRelease={handleRelease}
          onJoinQueue={handleJoinQueue}
          onLeaveQueue={handleLeaveQueue}
        />
      </div>

      <section className="sl-notice">
        <span>SMARTLIB / PRIORITY FORMULA</span>
        <p>
          Queue priority score equals +100 for active/upcoming department exams
          plus academic year rank × 10 (4th Year = 40, 3rd = 30, 2nd = 20, 1st =
          10), with earliest arrival breaking ties.
        </p>
      </section>
    </div>
  );
}
