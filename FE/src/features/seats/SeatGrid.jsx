import { Armchair, Clock, Sparkles, Users } from 'lucide-react';
import EmptyState from '../../components/feedback/EmptyState';
import LoadingState from '../../components/feedback/LoadingState';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';

function groupSeatsByDepartment(seats) {
  const groups = new Map();
  const sorted = [...seats].sort((a, b) =>
    String(a.seatCode || '').localeCompare(String(b.seatCode || ''), undefined, {
      numeric: true,
    })
  );

  for (const seat of sorted) {
    const dept = seat.department || 'General';
    if (!groups.has(dept)) {
      groups.set(dept, []);
    }
    groups.get(dept).push(seat);
  }

  return Array.from(groups.entries());
}

function getStatusMeta(status) {
  const normalized = String(status || 'available').toLowerCase();
  if (normalized === 'occupied') {
    return {
      key: 'occupied',
      label: 'Occupied',
      badgeVariant: 'danger',
      cardAccent: 'border-l-4 border-l-[#9a514b] bg-[#fbf6f4]',
    };
  }
  if (normalized === 'reserved') {
    return {
      key: 'reserved',
      label: 'Reserved',
      badgeVariant: 'warning',
      cardAccent: 'border-l-4 border-l-[#b59a68] bg-[#fffdf9]',
    };
  }
  return {
    key: 'available',
    label: 'Available',
    badgeVariant: 'success',
    cardAccent: 'border-l-4 border-l-[#526c58] bg-[#fffdf9]',
  };
}

/**
 * Interactive zone/grid seat layout grouped by department with status badges,
 * exam-priority queue indicators, and selection handling.
 */
export default function SeatGrid({
  seats = [],
  selectedSeatCode = '',
  loading = false,
  hasActiveFilter = false,
  onSelectSeat,
  onResetFilter,
}) {
  if (loading && seats.length === 0) {
    return <LoadingState message="Loading study seats..." />;
  }

  if (!loading && seats.length === 0) {
    return (
      <EmptyState
        title={
          hasActiveFilter
            ? 'No seats in selected department'
            : 'No study seats configured'
        }
        description={
          hasActiveFilter
            ? 'Clear the department filter to browse study seats across all reading zones.'
            : 'Study seats will appear here once reading zones are initialized.'
        }
        action={
          hasActiveFilter && typeof onResetFilter === 'function' ? (
            <Button variant="outline" size="sm" onClick={onResetFilter}>
              Show all departments
            </Button>
          ) : null
        }
      />
    );
  }

  const groupedSeats = groupSeatsByDepartment(seats);

  return (
    <div className="space-y-6">
      {groupedSeats.map(([dept, deptSeats]) => {
        const availableCount = deptSeats.filter(
          (s) => String(s.status || 'available').toLowerCase() === 'available'
        ).length;

        return (
          <section key={dept} aria-label={`${dept} Reading Zone`} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(23,22,20,0.1)] pb-2">
              <div className="flex items-center gap-2">
                <Armchair className="h-4 w-4 text-[#5a4636]" aria-hidden="true" />
                <h3 className="font-['Playfair_Display',Georgia,serif] text-lg text-[#211f1c]">
                  {dept} Reading Zone
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant={availableCount > 0 ? 'success' : 'neutral'}>
                  {availableCount} available
                </Badge>
                <Badge variant="neutral">{deptSeats.length} total</Badge>
              </div>
            </div>

            <div
              className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
              role="list"
              aria-label={`${dept} seats`}
            >
              {deptSeats.map((seat) => {
                const isSelected = seat.seatCode === selectedSeatCode;
                const statusMeta = getStatusMeta(seat.status);
                const waitingQueue = Array.isArray(seat.waitingQueue)
                  ? seat.waitingQueue
                  : [];
                const queueCount = waitingQueue.length;
                const hasExamPriorityQueue = waitingQueue.some((entry) =>
                  Boolean(entry.hasExamSoon)
                );
                const occupantName = seat.currentOccupant?.studentName;

                const borderAccent = hasExamPriorityQueue && statusMeta.key === 'occupied'
                  ? 'border-l-4 border-l-[#b59a68] bg-[#fbf6f4]'
                  : statusMeta.cardAccent;

                return (
                  <button
                    key={seat._id || seat.seatCode}
                    type="button"
                    role="listitem"
                    aria-pressed={isSelected}
                    onClick={() => onSelectSeat?.(seat)}
                    className={`flex flex-col justify-between gap-3 rounded border p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b59a68] ${borderAccent} ${
                      isSelected
                        ? 'border-[#171614] ring-2 ring-[#171614]'
                        : 'border-[rgba(23,22,20,0.14)] hover:-translate-y-0.5 hover:border-[#5a4636]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#211f1c]">
                          {seat.seatCode}
                        </span>
                        <Badge variant={statusMeta.badgeVariant}>
                          {statusMeta.label}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-[#746b61]">{seat.department}</span>
                        {hasExamPriorityQueue && (
                          <Badge variant="warning" className="gap-1 text-[11px]">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            Exam Priority
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-[rgba(23,22,20,0.08)] pt-2 text-xs">
                      {statusMeta.key === 'occupied' ? (
                        <span
                          className="truncate font-medium text-[#211f1c]"
                          title={occupantName || 'Occupied'}
                        >
                          {occupantName ? `By ${occupantName}` : 'Occupied'}
                        </span>
                      ) : statusMeta.key === 'reserved' ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#76583d]">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Reserved
                        </span>
                      ) : (
                        <span className="font-medium text-[#506047]">
                          Ready to occupy
                        </span>
                      )}

                      {queueCount > 0 && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#eee4d7] px-1.5 py-0.5 text-[11px] font-semibold text-[#76583d]">
                          <Users className="h-3 w-3" aria-hidden="true" />
                          {queueCount}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
