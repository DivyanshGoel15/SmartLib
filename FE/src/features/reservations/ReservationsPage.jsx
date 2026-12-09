import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  cancelReservation,
  deleteReservation,
  getReservations,
  returnReservation
} from '../../api/reservationsApi';
import { getResourceById } from '../../api/resourcesApi';
import { getSeats, releaseSeat } from '../../api/seatsApi';
import { useAuth } from '../../context/AuthContext';
import LoadingState from '../../components/common/LoadingState';
import StatusBanner from '../../components/common/StatusBanner';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import ReservationTabs from './ReservationTabs';
import ReservationsList from './ReservationsList';
import ConfirmActionModal from './components/ConfirmActionModal';
import {
  extractUserSeatReservations,
  mergeResourceAndSeatReservations
} from './reservationUtils';
import './reservations.css';

export default function ReservationsPage() {
  const { user, isAuthenticated, isLoading: isAuthLoading, isAdmin } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [activeTab, setActiveTab] = useState('active');
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [returningId, setReturningId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [releasingSeatCode, setReleasingSeatCode] = useState(null);
  const [error, setError] = useState('');
  const [partialWarning, setPartialWarning] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [confirmError, setConfirmError] = useState('');

  const requestCounterRef = useRef(0);
  const hasLoadedRef = useRef(false);

  const loadReservations = useCallback(async () => {
    if (!isAuthenticated) {
      setReservations([]);
      return;
    }

    const requestId = ++requestCounterRef.current;
    if (!hasLoadedRef.current) {
      setIsInitialLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError('');
    setPartialWarning('');

    try {
      const [resourceResult, seatsResult] = await Promise.allSettled([
        getReservations(),
        getSeats()
      ]);
      if (requestId !== requestCounterRef.current) return;

      const resourcesOk = resourceResult.status === 'fulfilled';
      const seatsOk = seatsResult.status === 'fulfilled';

      if (!resourcesOk && !seatsOk) {
        const primaryErr = resourceResult.reason || seatsResult.reason;
        throw primaryErr;
      }

      const resourceList = resourcesOk && Array.isArray(resourceResult.value?.data)
        ? resourceResult.value.data
        : [];
      const rawSeats = seatsOk && Array.isArray(seatsResult.value)
        ? seatsResult.value
        : [];
      const userSeatList = extractUserSeatReservations(rawSeats, { user, isAdmin });

      setReservations(mergeResourceAndSeatReservations(resourceList, userSeatList));
      hasLoadedRef.current = true;

      if (!resourcesOk) {
        setPartialWarning(
          resourceResult.reason?.message ||
            'Resource reservations could not be loaded right now; showing seat reservations only.'
        );
      } else if (!seatsOk) {
        setPartialWarning(
          seatsResult.reason?.message ||
            'Study seat reservations could not be loaded right now; showing resource reservations only.'
        );
      }
    } catch (err) {
      if (requestId !== requestCounterRef.current) return;
      const message =
        err?.status === 401
          ? 'Your session has expired. Please sign in again to view your reservations.'
          : err?.message || 'Failed to load reservations.';
      setError(message);
      if (!hasLoadedRef.current) {
        setReservations([]);
      }
    } finally {
      if (requestId === requestCounterRef.current) {
        setIsInitialLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [isAuthenticated, user, isAdmin]);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  const counts = useMemo(() => {
    const active = reservations.filter(r => r.status === 'active').length;
    const returned = reservations.filter(r => r.status === 'returned').length;
    const cancelled = reservations.filter(r => r.status === 'cancelled').length;
    return {
      active,
      returned,
      cancelled,
      all: reservations.length
    };
  }, [reservations]);

  const filteredReservations = useMemo(() => {
    if (activeTab === 'all') return reservations;
    return reservations.filter(item => String(item.status).toLowerCase() === activeTab);
  }, [reservations, activeTab]);

  const refreshResourceAvailabilitySummary = async resourceId => {
    if (!resourceId) return '';
    try {
      const res = await getResourceById(resourceId);
      const updated = res?.data;
      if (
        updated &&
        updated.availableQuantity !== undefined &&
        updated.totalQuantity !== undefined
      ) {
        return ` Updated availability: ${updated.availableQuantity}/${updated.totalQuantity} copies.`;
      }
    } catch {
      // Ignore background resource availability fetch errors so reservation workflow succeeds cleanly
    }
    return '';
  };

  const openConfirmAction = (type, reservation) => {
    setConfirmError('');
    setPendingAction({ type, reservation });
  };

  const closeConfirmAction = () => {
    if (returningId || cancellingId || deletingId || releasingSeatCode) return;
    setPendingAction(null);
    setConfirmError('');
  };

  const executePendingAction = async () => {
    if (!pendingAction) return;
    const { type, reservation } = pendingAction;
    const reservationId = reservation.customId || reservation.id || reservation._id;
    const resourceRef = reservation.resourceId || reservation.resource;

    setConfirmError('');
    setError('');
    setFeedback(null);

    if (type === 'return') {
      setReturningId(reservationId);
      try {
        const result = await returnReservation(reservationId);
        await loadReservations();
        const availabilityNote = await refreshResourceAvailabilitySummary(resourceRef);
        setFeedback({
          type: 'success',
          message: `${result?.message || `${reservation.resourceName} returned successfully.`}${availabilityNote}`
        });
        setPendingAction(null);
      } catch (err) {
        setConfirmError(err?.message || 'Unable to return reservation.');
      } finally {
        setReturningId(null);
      }
      return;
    }

    if (type === 'cancel') {
      setCancellingId(reservationId);
      try {
        const result = await cancelReservation(reservationId);
        await loadReservations();
        const availabilityNote = await refreshResourceAvailabilitySummary(resourceRef);
        setFeedback({
          type: 'success',
          message: `${result?.message || `${reservation.resourceName} reservation cancelled.`}${availabilityNote}`
        });
        setPendingAction(null);
      } catch (err) {
        setConfirmError(err?.message || 'Unable to cancel reservation.');
      } finally {
        setCancellingId(null);
      }
      return;
    }

    if (type === 'release-seat') {
      const seatCode = reservation.seatCode;
      setReleasingSeatCode(seatCode);
      try {
        const result = await releaseSeat(seatCode);
        await loadReservations();
        setFeedback({
          type: 'success',
          message: result?.message || `Seat ${seatCode} released successfully.`
        });
        setPendingAction(null);
      } catch (err) {
        setConfirmError(err?.message || 'Unable to release study seat.');
      } finally {
        setReleasingSeatCode(null);
      }
      return;
    }

    if (type === 'delete') {
      setDeletingId(reservationId);
      try {
        const result = await deleteReservation(reservationId);
        await loadReservations();
        setFeedback({
          type: 'success',
          message: result?.message || 'Reservation record deleted.'
        });
        setPendingAction(null);
      } catch (err) {
        setConfirmError(err?.message || 'Unable to delete reservation.');
      } finally {
        setDeletingId(null);
      }
    }
  };

  if (isAuthLoading) {
    return (
      <div className="smartlib-container">
        <LoadingState message="Checking authentication session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="smartlib-container">
        <EmptyState
          title="Sign in to view reservations"
          description="Reservations are protected by JWT authentication. Sign in first or browse the public library resources catalog."
          action={
            <>
              <Link to="/login" className="btn-primary">
                Go to Sign In
              </Link>
              <Link to="/resources" className="btn-secondary">
                Browse Resources
              </Link>
            </>
          }
        />
      </div>
    );
  }

  const confirmConfig = (() => {
    if (!pendingAction) return null;
    const { type, reservation } = pendingAction;
    if (type === 'return') {
      return {
        eyebrow: 'RETURN RESOURCE',
        title: `Return ${reservation.resourceName}?`,
        message: 'Confirming this return will mark the reservation as returned and restore the copy to catalog inventory.',
        confirmLabel: 'Confirm Return',
        confirmVariant: 'primary'
      };
    }
    if (type === 'cancel') {
      return {
        eyebrow: 'CANCEL RESERVATION',
        title: `Cancel ${reservation.resourceName}?`,
        message: 'Cancelling this active reservation will release your hold and restore availability in the catalog.',
        confirmLabel: 'Confirm Cancel',
        confirmVariant: 'danger'
      };
    }
    if (type === 'release-seat') {
      return {
        eyebrow: 'RELEASE STUDY SEAT',
        title: `Release ${reservation.resourceName}?`,
        message: 'Releasing this seat makes it available or assigns it to the next student in the priority waiting queue.',
        confirmLabel: 'Confirm Release',
        confirmVariant: 'primary'
      };
    }
    return {
      eyebrow: 'REMOVE HISTORY RECORD',
      title: `Remove ${reservation.resourceName} record?`,
      message: 'This will permanently remove the completed reservation record from your history.',
      confirmLabel: 'Remove Record',
      confirmVariant: 'danger'
    };
  })();

  const isConfirmBusy = Boolean(returningId || cancellingId || deletingId || releasingSeatCode);

  return (
    <div className="smartlib-container">
      <header className="reservations-page-header">
        <div>
          <p className="reservations-eyebrow">SMARTLIB / ACCOUNT</p>
          <h1>
            {isAdmin ? 'All ' : 'My '}
            <span>Reservations</span>
          </h1>
          <p className="reservations-subtitle">
            Signed in as <strong>{user?.name || user?.email}</strong>
            {user?.department ? ` · ${user.department}` : ''}
            {user?.role ? ` (${user.role})` : ''}. Track active reservations, return items, and
            inspect reservation history.
          </p>
        </div>

        <Link to="/resources" className="btn-primary">
          Browse Resources →
        </Link>
      </header>

      <section className="reservations-stats-grid" aria-label="Reservation statistics">
        <article className="reservation-stat-card">
          <span className="reservation-stat-label">Active</span>
          <strong className="reservation-stat-number">{counts.active}</strong>
          <p className="reservation-stat-desc">Active resources (max 2) & study seats</p>
        </article>
        <article className="reservation-stat-card">
          <span className="reservation-stat-label">Returned</span>
          <strong className="reservation-stat-number">{counts.returned}</strong>
          <p className="reservation-stat-desc">Completed reservations</p>
        </article>
        <article className="reservation-stat-card">
          <span className="reservation-stat-label">Total</span>
          <strong className="reservation-stat-number">{counts.all}</strong>
          <p className="reservation-stat-desc">All recorded reservations</p>
        </article>
      </section>

      {feedback && (
        <StatusBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      {partialWarning && (
        <StatusBanner
          type="info"
          message={partialWarning}
          onClose={() => setPartialWarning('')}
        />
      )}

      {error && (
        <div className="reservations-error-wrap">
          <ErrorMessage message={error} onRetry={loadReservations} />
        </div>
      )}

      <div className="reservations-toolbar">
        <ReservationTabs activeTab={activeTab} counts={counts} onChange={setActiveTab} />

        <button
          type="button"
          className="btn-secondary"
          onClick={loadReservations}
          disabled={isInitialLoading || isRefreshing}
        >
          {isRefreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && reservations.length === 0 && !isInitialLoading ? null : (
        <ReservationsList
          reservations={filteredReservations}
          isLoading={isInitialLoading}
          returningId={returningId}
          cancellingId={cancellingId}
          deletingId={deletingId}
          releasingSeatCode={releasingSeatCode}
          onReturn={reservation => openConfirmAction('return', reservation)}
          onCancel={reservation => openConfirmAction('cancel', reservation)}
          onDelete={reservation => openConfirmAction('delete', reservation)}
          onReleaseSeat={reservation => openConfirmAction('release-seat', reservation)}
          emptyTitle={
            activeTab === 'active'
              ? 'No active reservations'
              : `No ${activeTab === 'all' ? '' : `${activeTab} `}reservations`
          }
          emptyDescription={
            activeTab === 'active'
              ? 'You do not have any active resource reservations right now.'
              : 'No reservations match this status tab.'
          }
        />
      )}

      {confirmConfig && (
        <ConfirmActionModal
          isOpen={Boolean(pendingAction)}
          eyebrow={confirmConfig.eyebrow}
          title={confirmConfig.title}
          message={confirmConfig.message}
          confirmLabel={confirmConfig.confirmLabel}
          confirmVariant={confirmConfig.confirmVariant}
          isBusy={isConfirmBusy}
          error={confirmError}
          onConfirm={executePendingAction}
          onClose={closeConfirmAction}
        />
      )}
    </div>
  );
}
