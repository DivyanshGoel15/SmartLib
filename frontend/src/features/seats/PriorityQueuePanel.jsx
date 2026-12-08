import { useEffect, useMemo, useState } from 'react';
import { ACADEMIC_YEARS } from '../../constants/library';
import { useAuth } from '../../context/AuthContext';

const YEARS = ACADEMIC_YEARS;

function getYearNumber(year) {
  if (typeof year === 'number') return year;
  const match = String(year || '').match(/\d+/);
  return match ? Number(match[0]) : 0;
}

function computePriorityScore(year, hasExamSoon) {
  return (hasExamSoon ? 100 : 0) + getYearNumber(year) * 10;
}

function sortQueueEntries(queue = []) {
  return [...queue].sort((a, b) => {
    const scoreA =
      typeof a.priorityScore === 'number'
        ? a.priorityScore
        : computePriorityScore(a.year, Boolean(a.hasExamSoon));
    const scoreB =
      typeof b.priorityScore === 'number'
        ? b.priorityScore
        : computePriorityScore(b.year, Boolean(b.hasExamSoon));

    if (scoreA !== scoreB) {
      return scoreB - scoreA;
    }

    const timeA = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
    const timeB = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
    return timeA - timeB;
  });
}

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function PriorityQueuePanel({
  seat,
  hasUpcomingExam = false,
  submitting = false,
  onOccupy,
  onRelease,
  onJoinQueue,
  onLeaveQueue,
}) {
  const { user, role } = useAuth();

  const isStaff = ['library_admin', 'admin', 'faculty'].includes(role);
  const currentUserIds = useMemo(
    () =>
      [user?.id, user?._id, user?.studentId]
        .filter(Boolean)
        .map((val) => String(val)),
    [user?.id, user?._id, user?.studentId]
  );

  const defaultStudentId = user?.studentId || user?.id || user?._id || '';
  const defaultStudentName = user?.name || '';
  const defaultYear = YEARS.includes(user?.year) ? user.year : '1st Year';

  const [occupyStudentId, setOccupyStudentId] = useState(defaultStudentId);
  const [occupyStudentName, setOccupyStudentName] = useState(defaultStudentName);

  const [queueStudentId, setQueueStudentId] = useState(defaultStudentId);
  const [queueStudentName, setQueueStudentName] = useState(defaultStudentName);
  const [queueYear, setQueueYear] = useState(defaultYear);
  const [hasExamSoon, setHasExamSoon] = useState(Boolean(hasUpcomingExam));
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    setOccupyStudentId(defaultStudentId);
    setOccupyStudentName(defaultStudentName);
    setQueueStudentId(defaultStudentId);
    setQueueStudentName(defaultStudentName);
    setQueueYear(defaultYear);
  }, [defaultStudentId, defaultStudentName, defaultYear]);

  useEffect(() => {
    setHasExamSoon(Boolean(hasUpcomingExam));
  }, [hasUpcomingExam, seat?.seatCode]);

  useEffect(() => {
    setLocalError('');
  }, [seat?.seatCode]);

  const sortedQueue = useMemo(
    () => sortQueueEntries(seat?.waitingQueue || []),
    [seat?.waitingQueue]
  );

  if (!seat) {
    return (
      <aside className="sl-panel sl-seat-side-panel" aria-label="Seat details">
        <div className="sl-panel-heading">
          <div>
            <p className="sl-eyebrow">SEAT INSPECTOR</p>
            <h2>Select a seat</h2>
          </div>
        </div>
        <p className="sl-seat-panel-hint">
          Click any study seat in the grid to view occupancy details, reserve an
          available seat, or join the priority waiting queue.
        </p>
      </aside>
    );
  }

  const isOccupied = String(seat.status || '').toLowerCase() === 'occupied';
  const occupantId = String(seat.currentOccupant?.studentId || '');
  const isOccupant = Boolean(occupantId && currentUserIds.includes(occupantId));
  const canRelease = isOccupied && (isOccupant || isStaff);

  const alreadyQueued = sortedQueue.some((entry) =>
    currentUserIds.includes(String(entry.studentId))
  );

  const previewScore = computePriorityScore(queueYear, hasExamSoon);
  const topQueuedStudent = sortedQueue[0] || null;

  const handleOccupySubmit = async (event) => {
    event.preventDefault();
    setLocalError('');

    const sid = occupyStudentId.trim();
    const sname = occupyStudentName.trim();
    if (!sid || !sname) {
      setLocalError('Student ID and Student Name are required to occupy a seat.');
      return;
    }

    await onOccupy?.(seat.seatCode, { studentId: sid, studentName: sname });
  };

  const handleJoinQueueSubmit = async (event) => {
    event.preventDefault();
    setLocalError('');

    const sid = queueStudentId.trim();
    const sname = queueStudentName.trim();
    if (!sid || !sname || !queueYear) {
      setLocalError('Student ID, Student Name, and Year are required to join the queue.');
      return;
    }

    await onJoinQueue?.(seat.seatCode, {
      studentId: sid,
      studentName: sname,
      year: queueYear,
      hasExamSoon: Boolean(hasExamSoon),
    });
  };

  return (
    <aside className="sl-panel sl-seat-side-panel" aria-label="Selected seat panel">
      <div className="sl-panel-heading">
        <div>
          <p className="sl-eyebrow">{seat.department} READING ZONE</p>
          <h2>{seat.seatCode}</h2>
        </div>
        <span
          className={`sl-status-badge ${isOccupied ? 'active' : 'normal'}`}
        >
          {isOccupied ? 'OCCUPIED' : 'AVAILABLE'}
        </span>
      </div>

      {localError && (
        <div className="sl-error-box sl-seat-inline-error" role="alert">
          <span>{localError}</span>
        </div>
      )}

      {!isOccupied ? (
        <form className="sl-seat-action-form" onSubmit={handleOccupySubmit}>
          <p className="sl-seat-panel-hint">
            This seat is available. Confirm your student details to occupy it.
          </p>

          <div className="sl-seat-field">
            <label htmlFor="occupy-student-id">Student ID</label>
            <input
              id="occupy-student-id"
              type="text"
              value={occupyStudentId}
              onChange={(e) => setOccupyStudentId(e.target.value)}
              placeholder="e.g. STU2026001"
              disabled={submitting}
              required
            />
          </div>

          <div className="sl-seat-field">
            <label htmlFor="occupy-student-name">Student Name</label>
            <input
              id="occupy-student-name"
              type="text"
              value={occupyStudentName}
              onChange={(e) => setOccupyStudentName(e.target.value)}
              placeholder="Your full name"
              disabled={submitting}
              required
            />
          </div>

          <button
            type="submit"
            className="sl-seat-primary-btn"
            disabled={submitting}
          >
            {submitting ? 'Occupying Seat...' : 'Occupy Seat →'}
          </button>
        </form>
      ) : (
        <div className="sl-seat-occupied-stack">
          <div className="sl-seat-occupant-box">
            <span className="sl-eyebrow">CURRENT OCCUPANT</span>
            <strong>{seat.currentOccupant?.studentName || 'Unknown Student'}</strong>
            <small>
              ID: {seat.currentOccupant?.studentId || '—'}
              {seat.currentOccupant?.startTime
                ? ` · Since ${formatTime(seat.currentOccupant.startTime)}`
                : ''}
            </small>

            {canRelease && (
              <div className="sl-seat-release-wrap">
                {topQueuedStudent && (
                  <p className="sl-seat-autoassign-note">
                    Releasing will auto-assign this seat to{' '}
                    <strong>{topQueuedStudent.studentName}</strong> (#1 in queue,
                    Priority {topQueuedStudent.priorityScore ?? computePriorityScore(topQueuedStudent.year, topQueuedStudent.hasExamSoon)}).
                  </p>
                )}
                <button
                  type="button"
                  className="sl-seat-danger-btn"
                  disabled={submitting}
                  onClick={() => onRelease?.(seat.seatCode)}
                >
                  {submitting ? 'Releasing...' : 'Release Seat'}
                </button>
              </div>
            )}
          </div>

          {!isOccupant && (
            <form className="sl-seat-action-form" onSubmit={handleJoinQueueSubmit}>
              <div className="sl-seat-subheader">
                <p className="sl-eyebrow">JOIN PRIORITY QUEUE</p>
                <span className="sl-seat-score-pill">
                  Score: {previewScore}
                </span>
              </div>

              <div className="sl-seat-two-col">
                <div className="sl-seat-field">
                  <label htmlFor="queue-student-id">Student ID</label>
                  <input
                    id="queue-student-id"
                    type="text"
                    value={queueStudentId}
                    onChange={(e) => setQueueStudentId(e.target.value)}
                    disabled={submitting || alreadyQueued}
                    required
                  />
                </div>

                <div className="sl-seat-field">
                  <label htmlFor="queue-student-name">Student Name</label>
                  <input
                    id="queue-student-name"
                    type="text"
                    value={queueStudentName}
                    onChange={(e) => setQueueStudentName(e.target.value)}
                    disabled={submitting || alreadyQueued}
                    required
                  />
                </div>
              </div>

              <div className="sl-seat-field">
                <label htmlFor="queue-student-year">Academic Year</label>
                <select
                  id="queue-student-year"
                  value={queueYear}
                  onChange={(e) => setQueueYear(e.target.value)}
                  disabled={submitting || alreadyQueued}
                >
                  {YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr} (+{getYearNumber(yr) * 10} pts)
                    </option>
                  ))}
                </select>
              </div>

              <label className="sl-seat-checkbox-row" htmlFor="queue-exam-soon">
                <input
                  id="queue-exam-soon"
                  type="checkbox"
                  checked={hasExamSoon}
                  onChange={(e) => setHasExamSoon(e.target.checked)}
                  disabled={submitting || alreadyQueued}
                />
                <span>
                  I have an upcoming exam (+100 priority points)
                  {hasUpcomingExam && ' — Detected for your department'}
                </span>
              </label>

              <button
                type="submit"
                className="sl-seat-primary-btn"
                disabled={submitting || alreadyQueued}
              >
                {alreadyQueued
                  ? 'Already in Queue'
                  : submitting
                    ? 'Joining Queue...'
                    : 'Join Priority Queue →'}
              </button>
            </form>
          )}

          <div className="sl-seat-waitlist-section">
            <div className="sl-seat-subheader">
              <p className="sl-eyebrow">LIVE WAITLIST ({sortedQueue.length})</p>
              <small>Sorted by priorityScore</small>
            </div>

            {sortedQueue.length === 0 ? (
              <p className="sl-seat-panel-hint">
                No students are waiting for this seat.
              </p>
            ) : (
              <ul className="sl-seat-waitlist">
                {sortedQueue.map((entry, index) => {
                  const score =
                    typeof entry.priorityScore === 'number'
                      ? entry.priorityScore
                      : computePriorityScore(entry.year, Boolean(entry.hasExamSoon));
                  const canLeave =
                    isStaff || currentUserIds.includes(String(entry.studentId));

                  return (
                    <li
                      key={`${entry.studentId}-${index}`}
                      className="sl-seat-waitlist-item"
                    >
                      <div className="sl-seat-waitlist-info">
                        <div className="sl-seat-waitlist-title">
                          <span className="sl-seat-rank">#{index + 1}</span>
                          <strong>{entry.studentName}</strong>
                        </div>
                        <div className="sl-seat-waitlist-badges">
                          <span className="sl-seat-meta-pill">{entry.year}</span>
                          <span
                            className={`sl-seat-meta-pill ${
                              entry.hasExamSoon ? 'exam' : ''
                            }`}
                          >
                            {entry.hasExamSoon ? 'Exam Priority' : 'Regular'}
                          </span>
                          <span className="sl-seat-meta-pill score">
                            Priority {score}
                          </span>
                        </div>
                      </div>

                      {canLeave && (
                        <button
                          type="button"
                          className="sl-seat-leave-btn"
                          disabled={submitting}
                          onClick={() =>
                            onLeaveQueue?.(seat.seatCode, entry.studentId)
                          }
                        >
                          Leave
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
