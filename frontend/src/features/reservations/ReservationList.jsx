import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import './reservations.css';

function formatDate(dateValue) {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString();
}

export default function ReservationList({
  reservations = [],
  isLoading = false,
  returningId = null,
  deletingId = null,
  onReturn = null,
  onDelete = null,
  emptyTitle = 'No reservations found',
  emptyDescription = 'Reserve a book or equipment item from the resource catalog to see it here.'
}) {
  if (isLoading) {
    return <LoadingState message="Loading reservations..." />;
  }

  if (!reservations.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="reservation-grid">
      {reservations.map(reservation => {
        const reservationId = reservation.customId || reservation.id || reservation._id;
        const status = String(reservation.status || 'active').toLowerCase();
        const isActive = status === 'active';
        const isBusyReturning = returningId === reservationId;
        const isBusyDeleting = deletingId === reservationId;

        return (
          <article key={reservation._id || reservationId} className="reservation-card">
            <div className="reservation-card-top">
              <span className="reservation-type">RESOURCE RESERVATION</span>
              <span className={`reservation-status status-${status}`}>{status}</span>
            </div>

            <h3>{reservation.resourceName}</h3>

            <div className="reservation-info">
              <p>
                <strong>Reservation ID:</strong> {reservationId}
              </p>
              <p>
                <strong>Resource ID:</strong> {reservation.resourceId}
              </p>
              {reservation.department && (
                <p>
                  <strong>Department:</strong> {reservation.department}
                </p>
              )}
              {reservation.userName && (
                <p>
                  <strong>Reserved By:</strong> {reservation.userName}
                  {reservation.userRole ? ` (${reservation.userRole})` : ''}
                </p>
              )}
              <p>
                <strong>Reserved At:</strong> {formatDate(reservation.reservedAt)}
              </p>
              {reservation.returnedAt && (
                <p>
                  <strong>Returned At:</strong> {formatDate(reservation.returnedAt)}
                </p>
              )}
            </div>

            <div className="reservation-card-actions">
              {isActive && typeof onReturn === 'function' && (
                <button
                  type="button"
                  className="return-btn"
                  disabled={isBusyReturning}
                  onClick={() => onReturn(reservation)}
                >
                  {isBusyReturning ? 'Returning...' : 'Return Resource'}
                </button>
              )}

              {!isActive && typeof onDelete === 'function' && (
                <button
                  type="button"
                  className="btn-danger"
                  disabled={isBusyDeleting}
                  onClick={() => onDelete(reservation)}
                >
                  {isBusyDeleting ? 'Removing...' : 'Remove Record'}
                </button>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
