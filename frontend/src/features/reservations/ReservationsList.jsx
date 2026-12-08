import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ReservationCard from './ReservationCard';
import './reservations.css';

export default function ReservationsList({
  reservations = [],
  isLoading = false,
  returningId = null,
  cancellingId = null,
  deletingId = null,
  onReturn = null,
  onCancel = null,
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
        return (
          <ReservationCard
            key={reservation._id || reservationId}
            reservation={reservation}
            isBusyReturning={returningId === reservationId}
            isBusyCancelling={cancellingId === reservationId}
            isBusyDeleting={deletingId === reservationId}
            onReturn={onReturn}
            onCancel={onCancel}
            onDelete={onDelete}
          />
        );
      })}
    </div>
  );
}
