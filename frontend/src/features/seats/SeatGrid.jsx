import Loader from '../../components/common/Loader';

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
    return { label: 'OCCUPIED', className: 'occupied' };
  }
  if (normalized === 'reserved') {
    return { label: 'RESERVED', className: 'reserved' };
  }
  return { label: 'AVAILABLE', className: 'available' };
}

export default function SeatGrid({
  seats = [],
  selectedSeatCode = '',
  loading = false,
  onSelectSeat,
}) {
  if (loading && seats.length === 0) {
    return <Loader message="Loading study seats..." />;
  }

  if (!loading && seats.length === 0) {
    return (
      <div className="sl-seats-empty" role="status">
        No study seats found for the selected department.
      </div>
    );
  }

  const groupedSeats = groupSeatsByDepartment(seats);

  return (
    <div className="sl-seats-groups">
      {groupedSeats.map(([dept, deptSeats]) => (
        <div key={dept} className="sl-seats-dept-group">
          <div className="sl-seats-dept-header">
            <h3>{dept} Reading Zone</h3>
            <span>{deptSeats.length} seats</span>
          </div>

          <div className="sl-seat-grid" role="list" aria-label={`${dept} seats`}>
            {deptSeats.map((seat) => {
              const isSelected = seat.seatCode === selectedSeatCode;
              const statusMeta = getStatusMeta(seat.status);
              const queueCount = Array.isArray(seat.waitingQueue)
                ? seat.waitingQueue.length
                : 0;
              const occupantName = seat.currentOccupant?.studentName;

              return (
                <button
                  key={seat._id || seat.seatCode}
                  type="button"
                  role="listitem"
                  aria-pressed={isSelected}
                  className={`sl-seat-card ${statusMeta.className} ${
                    isSelected ? 'selected' : ''
                  }`}
                  onClick={() => onSelectSeat?.(seat)}
                >
                  <div className="sl-seat-card-top">
                    <strong className="sl-seat-code">{seat.seatCode}</strong>
                    <span className={`sl-seat-status ${statusMeta.className}`}>
                      {statusMeta.label}
                    </span>
                  </div>

                  <span className="sl-seat-dept">{seat.department}</span>

                  <div className="sl-seat-card-footer">
                    {statusMeta.className === 'occupied' ? (
                      <span className="sl-seat-occupant" title={occupantName || 'Occupied'}>
                        {occupantName ? `By ${occupantName}` : 'Occupied'}
                      </span>
                    ) : (
                      <span className="sl-seat-open-label">Ready to occupy</span>
                    )}

                    {queueCount > 0 && (
                      <span className="sl-seat-queue-badge">
                        {queueCount} waiting
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
