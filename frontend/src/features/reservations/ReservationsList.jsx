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
  releasingSeatCode = null,
  onReturn = null,
  onCancel = null,
  onDelete = null,
  onReleaseSeat = null,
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
        const isSeat = reservation.itemKind === 'seat';
        return (
          <ReservationCard
            key={isSeat ? `seat-${reservation.seatCode}` : reservation._id || reservationId}
            reservation={reservation}
            isBusyReturning={!isSeat && returningId === reservationId}
            isBusyCancelling={!isSeat && cancellingId === reservationId}
            isBusyDeleting={!isSeat && deletingId === reservationId}
            isBusyReleasing={isSeat && releasingSeatCode === reservation.seatCode}
            onReturn={onReturn}
            onCancel={onCancel}
            onDelete={onDelete}
            onReleaseSeat={onReleaseSeat}
          />
        );
      })}
    </div>
  );
}
