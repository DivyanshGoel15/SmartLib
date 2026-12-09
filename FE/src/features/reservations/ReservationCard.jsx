import { Link } from 'react-router-dom';

function formatDate(dateValue) {
  if (!dateValue) return '—';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString();
}

export default function ReservationCard({
  reservation,
  isBusyReturning = false,
  isBusyCancelling = false,
  isBusyDeleting = false,
  isBusyReleasing = false,
  onReturn = null,
  onCancel = null,
  onDelete = null,
  onReleaseSeat = null
}) {
  const isSeat = reservation.itemKind === 'seat';
  const reservationId = reservation.customId || reservation.id || reservation._id;
  const status = String(reservation.status || 'active').toLowerCase();
  const isActive = status === 'active';
  const resourceRef = reservation.resourceId || reservation.resource;
  const detailsPath = isSeat
    ? '/seats'
    : resourceRef
      ? `/resources/${encodeURIComponent(String(resourceRef))}`
      : null;
  const isAnyBusy = isBusyReturning || isBusyCancelling || isBusyDeleting || isBusyReleasing;

  return (
    <article className="reservation-card">
      <div className="reservation-card-top">
        <span className="reservation-type">
          {isSeat ? 'SEAT RESERVATION' : 'RESOURCE RESERVATION'}
        </span>
        <span className={`reservation-status status-${status}`}>{status}</span>
      </div>

      <h3>
        {detailsPath ? (
          <Link to={detailsPath} className="reservation-resource-link">
            {reservation.resourceName}
          </Link>
        ) : (
          reservation.resourceName
        )}
      </h3>

      <div className="reservation-info">
        {isSeat ? (
          <p>
            <strong>Seat Code:</strong> {reservation.seatCode}
          </p>
        ) : (
          <>
            <p>
              <strong>Reservation ID:</strong> {reservationId}
            </p>
            <p>
              <strong>Resource ID:</strong> {reservation.resourceId}
            </p>
          </>
        )}
        {reservation.department && (
          <p>
            <strong>Department:</strong> {reservation.department}
          </p>
        )}
        {reservation.userName && (
          <p>
            <strong>Reserved By:</strong> {reservation.userName}
            {!isSeat && reservation.userRole ? ` (${reservation.userRole})` : ''}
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
        {isActive && isSeat && typeof onReleaseSeat === 'function' && (
          <button
            type="button"
            className="return-btn"
            disabled={isAnyBusy}
            onClick={() => onReleaseSeat(reservation)}
          >
            {isBusyReleasing ? 'Releasing...' : 'Release Seat'}
          </button>
        )}

        {isActive && !isSeat && typeof onReturn === 'function' && (
          <button
            type="button"
            className="return-btn"
            disabled={isAnyBusy}
            onClick={() => onReturn(reservation)}
          >
            {isBusyReturning ? 'Returning...' : 'Return Resource'}
          </button>
        )}

        {isActive && !isSeat && typeof onCancel === 'function' && (
          <button
            type="button"
            className="btn-secondary reservation-cancel-btn"
            disabled={isAnyBusy}
            onClick={() => onCancel(reservation)}
          >
            {isBusyCancelling ? 'Cancelling...' : 'Cancel'}
          </button>
        )}

        {!isActive && !isSeat && typeof onDelete === 'function' && (
          <button
            type="button"
            className="btn-danger"
            disabled={isAnyBusy}
            onClick={() => onDelete(reservation)}
          >
            {isBusyDeleting ? 'Removing...' : 'Remove Record'}
          </button>
        )}
      </div>
    </article>
  );
}
