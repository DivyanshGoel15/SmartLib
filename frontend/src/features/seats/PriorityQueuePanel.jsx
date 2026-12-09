import {
  Armchair,
  ArrowRight,
  Award,
  CheckCircle2,
  LogOut,
  Sparkles,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { computeQueuePriorityScore } from '../../api/seatsApi';
import ErrorState from '../../components/feedback/ErrorState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import { ACADEMIC_YEARS } from '../../constants/library';
import useAuth from '../../hooks/useAuth';
import { formatTime } from '../../utils/formatters';

function sortQueueEntries(queue = []) {
  return [...queue].sort((a, b) => {
    const scoreA =
      typeof a.priorityScore === 'number'
        ? a.priorityScore
        : computeQueuePriorityScore(a.year, Boolean(a.hasExamSoon));
    const scoreB =
      typeof b.priorityScore === 'number'
        ? b.priorityScore
        : computeQueuePriorityScore(b.year, Boolean(b.hasExamSoon));

    if (scoreA !== scoreB) {
      return scoreB - scoreA;
    }

    const timeA = a.joinedAt ? new Date(a.joinedAt).getTime() : 0;
    const timeB = b.joinedAt ? new Date(b.joinedAt).getTime() : 0;
    return timeA - timeB;
  });
}

/**
 * Displays selected seat actions (book, release, join/leave queue) alongside
 * the live exam-priority queue, student rank/eligibility, and authorized auto-allocate trigger.
 */
export default function PriorityQueuePanel({
  seat,
  seats = [],
  priorityQueue = null,
  hasUpcomingExam = false,
  submitting = false,
  onOccupy,
  onRelease,
  onAutoAllocate,
  onJoinQueue,
  onLeaveQueue,
  onSelectSeatCode,
}) {
  const { user, role, isAdmin } = useAuth();
  const isStudent = role === 'student';

  const currentUserIds = useMemo(
    () =>
      [user?.id, user?._id, user?.studentId]
        .filter(Boolean)
        .map((val) => String(val)),
    [user?.id, user?._id, user?.studentId]
  );

  const [localError, setLocalError] = useState('');

  useEffect(() => {
    setLocalError('');
  }, [seat?.seatCode]);

  const sortedSeatQueue = useMemo(
    () => sortQueueEntries(seat?.waitingQueue || []),
    [seat?.waitingQueue]
  );

  const livePriorityQueue = useMemo(() => {
    if (Array.isArray(priorityQueue)) {
      return priorityQueue;
    }

    const entries = [];
    for (const item of seats) {
      const queue = Array.isArray(item.waitingQueue) ? item.waitingQueue : [];
      for (const entry of queue) {
        const priorityScore =
          typeof entry.priorityScore === 'number'
            ? entry.priorityScore
            : computeQueuePriorityScore(entry.year, Boolean(entry.hasExamSoon));
        entries.push({
          ...entry,
          priorityScore,
          seatCode: item.seatCode,
          department: item.department,
          seatStatus: item.status,
        });
      }
    }

    return sortQueueEntries(entries).map((entry, idx) => ({
      ...entry,
      rank: idx + 1,
    }));
  }, [priorityQueue, seats]);

  const nextAutoAllocatable = useMemo(
    () =>
      livePriorityQueue.find(
        (entry) => String(entry.seatStatus || '').toLowerCase() === 'occupied'
      ) || null,
    [livePriorityQueue]
  );

  const studentQueuePlacement = useMemo(() => {
    if (!isStudent) return null;
    return (
      livePriorityQueue.find((entry) =>
        currentUserIds.includes(String(entry.studentId))
      ) || null
    );
  }, [isStudent, livePriorityQueue, currentUserIds]);

  const userYear = ACADEMIC_YEARS.includes(user?.year) ? user.year : '';
  const previewScore = computeQueuePriorityScore(
    userYear || '1st Year',
    Boolean(hasUpcomingExam)
  );

  const isOccupied = seat
    ? String(seat.status || '').toLowerCase() === 'occupied'
    : false;
  const occupantId = String(seat?.currentOccupant?.studentId || '');
  const isOccupant = Boolean(occupantId && currentUserIds.includes(occupantId));
  const canRelease = Boolean(seat && isOccupied && (isOccupant || isAdmin));

  const deptMismatch = Boolean(
    isStudent &&
      seat &&
      user?.department &&
      String(user.department).trim().toLowerCase() !==
        String(seat.department || '').trim().toLowerCase()
  );
  const missingDept = Boolean(isStudent && !user?.department);
  const alreadyQueuedInSeat = sortedSeatQueue.some((entry) =>
    currentUserIds.includes(String(entry.studentId))
  );
  const topQueuedStudent = sortedSeatQueue[0] || null;

  const handleBookSeat = async () => {
    setLocalError('');
    if (!seat?.seatCode) return;
    if (missingDept) {
      setLocalError('A department must be associated with your account to book a seat.');
      return;
    }
    if (deptMismatch) {
      setLocalError(
        `Students can only book seats in their own department (${user.department}).`
      );
      return;
    }

    await onOccupy?.(seat.seatCode, {
      studentId: user?.studentId || user?.id || user?._id,
      studentName: user?.name,
    });
  };

  const handleJoinSeatQueue = async () => {
    setLocalError('');
    if (!seat?.seatCode) return;
    if (missingDept) {
      setLocalError('A department must be associated with your account to join a queue.');
      return;
    }
    if (deptMismatch) {
      setLocalError(
        `You can only join queues in your own department (${user.department}).`
      );
      return;
    }
    if (!userYear) {
      setLocalError('A valid academic year is required on your profile for queue priority.');
      return;
    }

    await onJoinQueue?.(seat.seatCode, {
      studentId: user?.studentId || user?.id || user?._id,
      studentName: user?.name,
      year: userYear,
      hasExamSoon: Boolean(hasUpcomingExam),
    });
  };

  return (
    <div className="space-y-4 lg:sticky lg:top-24">
      {/* Selected Seat Inspector */}
      {!seat ? (
        <Card
          header={
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5a4636]">
                Seat Inspector
              </p>
              <h2 className="font-['Playfair_Display',Georgia,serif] text-xl text-[#211f1c]">
                Select a seat
              </h2>
            </div>
          }
        >
          <div className="flex items-start gap-3 text-sm text-[#746b61]">
            <Armchair className="mt-0.5 h-5 w-5 shrink-0 text-[#8c7763]" aria-hidden="true" />
            <p className="leading-relaxed">
              Click any study seat in the reading zones to inspect occupancy,
              book an available seat, release your seat, or join an exam-priority
              waiting queue.
            </p>
          </div>
        </Card>
      ) : (
        <Card
          header={
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5a4636]">
                  {seat.department} Reading Zone
                </p>
                <h2 className="font-['Playfair_Display',Georgia,serif] text-2xl text-[#211f1c]">
                  {seat.seatCode}
                </h2>
              </div>
              <Badge variant={isOccupied ? 'danger' : 'success'}>
                {isOccupied ? 'Occupied' : 'Available'}
              </Badge>
            </div>
          }
        >
          <div className="space-y-4">
            {localError && (
              <ErrorState
                title="Action unavailable"
                message={localError}
                retryLabel="Dismiss"
                onRetry={() => setLocalError('')}
              />
            )}

            {!isOccupied ? (
              <div className="space-y-4">
                <p className="text-sm text-[#746b61]">
                  This study seat is open for immediate booking.
                </p>

                {isStudent ? (
                  <div className="space-y-3">
                    <div className="rounded border border-[rgba(23,22,20,0.12)] bg-[#fffdf9] p-3 text-xs text-[#5a4636]">
                      <p className="font-semibold text-[#211f1c]">
                        {user?.name || 'Student'}
                      </p>
                      <p className="mt-0.5 text-[#746b61]">
                        {user?.studentId || 'Account ID'} ·{' '}
                        {user?.department || 'No department'}
                        {user?.year ? ` · ${user.year}` : ''}
                      </p>
                    </div>

                    {(deptMismatch || missingDept) && (
                      <p className="rounded border border-[#dfd0bc] bg-[#eee4d7] px-3 py-2 text-xs text-[#76583d]">
                        {missingDept
                          ? 'Your account needs an assigned department before booking a seat.'
                          : `Available only to ${seat.department} students (your department: ${user.department}).`}
                      </p>
                    )}

                    <Button
                      type="button"
                      variant="primary"
                      className="w-full"
                      loading={submitting}
                      disabled={deptMismatch || missingDept}
                      onClick={handleBookSeat}
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      {submitting ? 'Booking Seat...' : 'Book Seat'}
                    </Button>
                  </div>
                ) : (
                  <p className="rounded border border-[rgba(23,22,20,0.12)] bg-[#fffdf9] p-3 text-xs text-[#746b61]">
                    Students in <span className="font-medium text-[#211f1c]">{seat.department}</span>{' '}
                    can book this seat directly from their portal.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Occupant Summary */}
                <div className="space-y-2 rounded border border-[rgba(23,22,20,0.14)] bg-[#fffdf9] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5a4636]">
                    Current Occupant
                  </p>
                  <p className="text-base font-semibold text-[#211f1c]">
                    {seat.currentOccupant?.studentName || 'Unknown Student'}
                  </p>
                  <p className="text-xs text-[#746b61]">
                    ID: {seat.currentOccupant?.studentId || '—'}
                    {seat.currentOccupant?.startTime
                      ? ` · Since ${formatTime(seat.currentOccupant.startTime)}`
                      : ''}
                  </p>

                  {canRelease && (
                    <div className="mt-3 space-y-2.5 border-t border-[rgba(23,22,20,0.1)] pt-3">
                      {topQueuedStudent && (
                        <p className="rounded bg-[#eee4d7] px-3 py-2 text-xs leading-relaxed text-[#76583d]">
                          Releasing will auto-allocate this seat to{' '}
                          <span className="font-semibold">
                            {topQueuedStudent.studentName}
                          </span>{' '}
                          (#1 in queue, Priority{' '}
                          {topQueuedStudent.priorityScore ??
                            computeQueuePriorityScore(
                              topQueuedStudent.year,
                              topQueuedStudent.hasExamSoon
                            )}
                          ).
                        </p>
                      )}
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        className="w-full"
                        loading={submitting}
                        onClick={() => onRelease?.(seat.seatCode)}
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        {submitting
                          ? 'Releasing...'
                          : isAdmin && topQueuedStudent
                            ? 'Release & Auto-Allocate'
                            : 'Release Seat'}
                      </Button>
                    </div>
                  )}
                </div>

                {/* Join Priority Queue (eligible non-occupant students) */}
                {isStudent && !isOccupant && (
                  <div className="space-y-3 rounded border border-[rgba(23,22,20,0.14)] bg-[#fffdf9] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5a4636]">
                        Join Priority Queue
                      </p>
                      <Badge variant={hasUpcomingExam ? 'warning' : 'neutral'}>
                        Score: {previewScore}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <Badge variant="neutral">
                        {userYear || 'Year not set'}
                      </Badge>
                      <Badge variant={hasUpcomingExam ? 'warning' : 'neutral'}>
                        {hasUpcomingExam
                          ? 'Exam Priority Eligible (+100)'
                          : 'Standard Priority'}
                      </Badge>
                    </div>

                    {(deptMismatch || missingDept || !userYear) && (
                      <p className="rounded border border-[#dfd0bc] bg-[#eee4d7] px-3 py-2 text-xs text-[#76583d]">
                        {missingDept
                          ? 'A department is required on your profile to join a queue.'
                          : deptMismatch
                            ? `Queues are scoped to your department (${user.department}).`
                            : 'A valid academic year is required on your profile to join a queue.'}
                      </p>
                    )}

                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      className="w-full"
                      loading={submitting}
                      disabled={
                        alreadyQueuedInSeat ||
                        deptMismatch ||
                        missingDept ||
                        !userYear
                      }
                      onClick={handleJoinSeatQueue}
                    >
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      {alreadyQueuedInSeat
                        ? 'Already in Seat Queue'
                        : submitting
                          ? 'Joining Queue...'
                          : 'Join Priority Queue'}
                    </Button>
                  </div>
                )}

                {/* Selected Seat Waitlist */}
                <div className="space-y-2.5 border-t border-[rgba(23,22,20,0.12)] pt-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5a4636]">
                      Seat Waitlist ({sortedSeatQueue.length})
                    </p>
                    <span className="text-[11px] text-[#746b61]">
                      Ranked by priority
                    </span>
                  </div>

                  {sortedSeatQueue.length === 0 ? (
                    <p className="text-xs text-[#746b61]">
                      No students are waiting for {seat.seatCode}.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {sortedSeatQueue.map((entry, index) => {
                        const score =
                          typeof entry.priorityScore === 'number'
                            ? entry.priorityScore
                            : computeQueuePriorityScore(
                                entry.year,
                                Boolean(entry.hasExamSoon)
                              );
                        const isSelf = currentUserIds.includes(
                          String(entry.studentId)
                        );
                        const canLeave = isAdmin || (isStudent && isSelf);

                        return (
                          <li
                            key={`${entry.studentId}-${index}`}
                            className="flex items-center justify-between gap-3 rounded border border-[rgba(23,22,20,0.12)] bg-[#fffdf9] p-3"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-['Playfair_Display',Georgia,serif] text-sm font-semibold text-[#5a4636]">
                                  #{index + 1}
                                </span>
                                <span className="truncate text-sm font-medium text-[#211f1c]">
                                  {entry.studentName}
                                </span>
                                {isSelf && <Badge variant="info">You</Badge>}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="neutral">{entry.year}</Badge>
                                <Badge
                                  variant={entry.hasExamSoon ? 'warning' : 'neutral'}
                                >
                                  {entry.hasExamSoon ? 'Exam Priority' : 'Regular'}
                                </Badge>
                                <Badge variant="success">Priority {score}</Badge>
                              </div>
                            </div>

                            {canLeave && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={submitting}
                                onClick={() =>
                                  onLeaveQueue?.(seat.seatCode, entry.studentId)
                                }
                              >
                                Leave
                              </Button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Live Exam-Priority Queue Overview + Auto-Allocate */}
      <Card
        header={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#5a4636]" aria-hidden="true" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5a4636]">
                  Live Priority Queue
                </p>
                <h3 className="text-sm font-semibold text-[#211f1c]">
                  Exam-Priority Ranking
                </h3>
              </div>
            </div>

            <Badge variant={livePriorityQueue.length > 0 ? 'warning' : 'neutral'}>
              {livePriorityQueue.length} waiting
            </Badge>
          </div>
        }
        footer={
          isAdmin && nextAutoAllocatable ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-[#5a4636]">
                Next handoff: <strong className="text-[#211f1c]">{nextAutoAllocatable.studentName}</strong>{' '}
                → {nextAutoAllocatable.seatCode}
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={submitting}
                onClick={() => onAutoAllocate?.(nextAutoAllocatable.seatCode)}
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                Auto-Allocate Next
              </Button>
            </div>
          ) : null
        }
      >
        <div className="space-y-3">
          {isStudent && (
            <div className="rounded border border-[rgba(23,22,20,0.12)] bg-[#fffdf9] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#211f1c]">
                  <Award className="h-3.5 w-3.5 text-[#5a4636]" aria-hidden="true" />
                  Your Eligibility
                </span>
                <Badge variant={hasUpcomingExam ? 'warning' : 'neutral'}>
                  {hasUpcomingExam ? 'Exam Boost (+100)' : 'Standard'}
                </Badge>
              </div>
              <p className="mt-1 text-[#746b61]">
                {studentQueuePlacement
                  ? `Currently ranked #${studentQueuePlacement.rank} overall on ${studentQueuePlacement.seatCode} (Priority ${studentQueuePlacement.priorityScore}).`
                  : hasUpcomingExam
                    ? `Active or upcoming ${user?.department || 'department'} exam detected. Projected score: ${previewScore}.`
                    : `Standard academic-year ranking (${userYear || 'Year unset'}). Projected score: ${previewScore}.`}
              </p>
            </div>
          )}

          {livePriorityQueue.length === 0 ? (
            <p className="text-xs text-[#746b61]">
              No students are currently waiting across the displayed reading zones.
            </p>
          ) : (
            <ul className="space-y-2">
              {livePriorityQueue.slice(0, 6).map((entry, idx) => {
                const isSelf = currentUserIds.includes(String(entry.studentId));
                return (
                  <li key={`${entry.seatCode}-${entry.studentId}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => onSelectSeatCode?.(entry.seatCode)}
                      className="flex w-full items-center justify-between gap-2 rounded border border-[rgba(23,22,20,0.12)] bg-[#fffdf9] px-3 py-2 text-left transition-colors hover:border-[#5a4636]"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-['Playfair_Display',Georgia,serif] text-sm font-semibold text-[#5a4636]">
                            #{entry.rank ?? idx + 1}
                          </span>
                          <span className="truncate text-xs font-semibold text-[#211f1c]">
                            {entry.studentName}
                          </span>
                          {isSelf && <Badge variant="info">You</Badge>}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="neutral">{entry.seatCode}</Badge>
                          <Badge variant="neutral">{entry.year}</Badge>
                          {entry.hasExamSoon && (
                            <Badge variant="warning" className="gap-1">
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              Exam
                            </Badge>
                          )}
                          <Badge variant="success">Pts {entry.priorityScore}</Badge>
                        </div>
                      </div>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-[#746b61]"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
