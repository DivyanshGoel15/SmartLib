import { Armchair, RefreshCw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getExamsByDepartment } from '../../api/examsApi';
import {
  autoAllocateSeat,
  bookSeat,
  getSeats,
  joinSeatQueue,
  leaveSeatQueue,
  releaseSeat,
} from '../../api/seatsApi';
import ErrorState from '../../components/feedback/ErrorState';
import { toast } from '../../components/feedback/Toast';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Select from '../../components/ui/Select';
import { ACADEMIC_DEPARTMENTS } from '../../constants/library';
import useAuth from '../../hooks/useAuth';
import { parseDate } from '../../utils/formatters';
import PriorityQueuePanel from './PriorityQueuePanel';
import SeatGrid from './SeatGrid';
import SeatLegend from './SeatLegend';

function hasUpcomingOrActiveExam(exams) {
  if (!Array.isArray(exams) || exams.length === 0) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return exams.some((exam) => {
    const end = parseDate(exam.endDate || exam.startDate);
    if (!end) return false;
    return end >= today;
  });
}

/**
 * Study Seats & Priority Queue feature component.
 * Integrates SeatLegend, SeatGrid, PriorityQueuePanel, seat booking,
 * seat release, and priority auto-allocation with loading, empty, and error states.
 */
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

  const requestCounterRef = useRef(0);

  const departments = useMemo(() => {
    const discovered = seats.map((s) => s.department).filter(Boolean);
    return Array.from(
      new Set([
        ...ACADEMIC_DEPARTMENTS,
        ...(user?.department ? [user.department] : []),
        ...discovered,
      ])
    );
  }, [user?.department, seats]);

  const loadSeats = useCallback(
    async (deptFilter = department, signal) => {
      const requestId = ++requestCounterRef.current;
      setLoading(true);
      setFetchError('');

      try {
        const list = await getSeats(deptFilter, { signal });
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
          return ownOrQueued ? ownOrQueued.seatCode : '';
        });
      } catch (err) {
        if (err?.name === 'AbortError' || err?.name === 'CanceledError') return;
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

  const detectUpcomingExams = useCallback(async (signal) => {
    const targetDept = user?.department;
    if (!targetDept) {
      setHasUpcomingExam(false);
      return;
    }

    try {
      const res = await getExamsByDepartment(targetDept, user?.year || '', { signal });
      const list = Array.isArray(res?.data) ? res.data : [];
      setHasUpcomingExam(hasUpcomingOrActiveExam(list));
    } catch (err) {
      if (err?.name === 'AbortError' || err?.name === 'CanceledError') return;
      setHasUpcomingExam(false);
    }
  }, [user?.department, user?.year]);

  useEffect(() => {
    const controller = new AbortController();
    loadSeats(department, controller.signal);
    return () => controller.abort();
  }, [department, loadSeats]);

  useEffect(() => {
    const controller = new AbortController();
    detectUpcomingExams(controller.signal);
    return () => controller.abort();
  }, [detectUpcomingExams]);

  const selectedSeat = useMemo(
    () => seats.find((seat) => seat.seatCode === selectedSeatCode) || null,
    [seats, selectedSeatCode]
  );

  const stats = useMemo(() => {
    const hasLoaded = !loading || seats.length > 0;
    if ((!hasLoaded && fetchError) || (loading && seats.length === 0)) {
      return {
        available: '—',
        occupied: '—',
        waiting: '—',
      };
    }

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

    return {
      available: String(available),
      occupied: String(occupied),
      waiting: String(waiting),
    };
  }, [seats, loading, fetchError]);

  const runSeatAction = async (actionFn) => {
    setActionError('');
    setSubmitting(true);

    try {
      const result = await actionFn();
      await loadSeats(department);
      if (result?.message) {
        toast.success(result.message);
      } else {
        toast.success('Seat status updated.');
      }
    } catch (err) {
      const message =
        err?.message || 'Seat operation failed. Please try again.';
      setActionError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOccupy = (seatCode, payload) =>
    runSeatAction(() => bookSeat(seatCode, payload));

  const handleRelease = (seatCode) =>
    runSeatAction(() => releaseSeat(seatCode));

  const handleAutoAllocate = (seatCode) => {
    setSelectedSeatCode(seatCode);
    return runSeatAction(() => autoAllocateSeat(seatCode));
  };

  const handleJoinQueue = (seatCode, payload) =>
    runSeatAction(() => joinSeatQueue(seatCode, payload));

  const handleLeaveQueue = (seatCode, studentId) =>
    runSeatAction(() => leaveSeatQueue(seatCode, studentId));

  return (
    <div className="space-y-6">
      {/* Derived Seat Availability Metrics */}
      <section
        aria-label="Seat availability summary"
        className="grid gap-4 sm:grid-cols-3"
      >
        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
              Available Seats
            </p>
            <Badge variant="success">Open</Badge>
          </div>
          <p className="mt-2 font-['Playfair_Display',Georgia,serif] text-3xl text-[#211f1c]">
            {stats.available}
          </p>
          <p className="mt-1 text-xs text-[#746b61]">
            Ready for immediate booking
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
              Occupied Seats
            </p>
            <Badge variant="danger">In Use</Badge>
          </div>
          <p className="mt-2 font-['Playfair_Display',Georgia,serif] text-3xl text-[#211f1c]">
            {stats.occupied}
          </p>
          <p className="mt-1 text-xs text-[#746b61]">
            Accepting priority waitlist entries
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5a4636]">
              Students Waiting
            </p>
            <Badge variant={hasUpcomingExam ? 'warning' : 'neutral'}>
              {hasUpcomingExam ? 'Exam Boost (+100)' : 'Standard'}
            </Badge>
          </div>
          <p className="mt-2 font-['Playfair_Display',Georgia,serif] text-3xl text-[#211f1c]">
            {stats.waiting}
          </p>
          <p className="mt-1 text-xs text-[#746b61]">
            {hasUpcomingExam
              ? 'Active/upcoming department exam priority'
              : 'Ranked by academic year & arrival time'}
          </p>
        </Card>
      </section>

      {actionError && (
        <ErrorState
          title="Seat operation failed"
          message={actionError}
          retryLabel="Dismiss"
          onRetry={() => setActionError('')}
        />
      )}

      {fetchError && (
        <ErrorState
          title="Unable to load study seats"
          message={fetchError}
          onRetry={() => loadSeats(department)}
        />
      )}

      {/* Workspace: Interactive Seat Grid + Priority Queue Inspector */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-7 xl:col-span-8">
          <Card
            header={
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#f3efe7] p-2 text-[#5a4636]">
                    <Armchair className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-semibold text-[#211f1c]">
                        Reading Zones
                      </h2>
                      <Badge variant="neutral">
                        {loading ? 'Syncing...' : `${seats.length} seats`}
                      </Badge>
                      {selectedSeatCode && (
                        <Badge variant="info">Selected: {selectedSeatCode}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-[#746b61]">
                      Select any seat to book, release, or manage its priority waitlist.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-48">
                    <Select
                      aria-label="Filter seats by department"
                      placeholder="All departments"
                      options={departments}
                      value={department}
                      onChange={(e) => {
                        setActionError('');
                        setDepartment(e.target.value);
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={loading}
                    onClick={() => {
                      loadSeats(department);
                      detectUpcomingExams();
                    }}
                  >
                    {!loading && (
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Refresh
                  </Button>
                </div>
              </div>
            }
          >
            <div className="space-y-5">
              <SeatLegend />

              <SeatGrid
                seats={seats}
                selectedSeatCode={selectedSeatCode}
                loading={loading}
                hasActiveFilter={Boolean(department)}
                onSelectSeat={(seat) => {
                  setActionError('');
                  setSelectedSeatCode(seat.seatCode);
                }}
                onResetFilter={() => setDepartment('')}
              />
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5 xl:col-span-4">
          <PriorityQueuePanel
            seat={selectedSeat}
            seats={seats}
            hasUpcomingExam={hasUpcomingExam}
            submitting={submitting}
            onOccupy={handleOccupy}
            onRelease={handleRelease}
            onAutoAllocate={handleAutoAllocate}
            onJoinQueue={handleJoinQueue}
            onLeaveQueue={handleLeaveQueue}
            onSelectSeatCode={(code) => {
              setActionError('');
              setSelectedSeatCode(code);
            }}
          />
        </div>
      </div>

      {/* Priority Formula Notice */}
      <Card>
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-[#f3efe7] p-2 text-[#5a4636]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5a4636]">
              SmartLib / Priority Formula
            </p>
            <p className="mt-1 text-sm text-[#746b61]">
              Queue priority score equals +100 for active or upcoming
              department examinations plus academic year rank × 10 (4th Year =
              40, 3rd = 30, 2nd = 20, 1st = 10), with earliest arrival breaking
              ties.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
