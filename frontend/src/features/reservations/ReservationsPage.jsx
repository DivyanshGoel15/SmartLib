import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  deleteReservation,
  getReservations,
  returnReservation
} from '../../api/reservationsApi';
import { useAuth } from '../../context/AuthContext';
import LoadingState from '../../components/common/LoadingState';
import StatusBanner from '../../components/common/StatusBanner';
import EmptyState from '../../components/common/EmptyState';
import ReservationList from './ReservationList';
import './reservations.css';

const STATUS_TABS = [
  { id: 'active', label: 'Active' },
  { id: 'returned', label: 'Returned' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'all', label: 'All' }
];

export default function ReservationsPage() {
  const { user, isAuthenticated, isLoading: isAuthLoading, isAdmin } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [activeTab, setActiveTab] = useState('active');
  const [isLoading, setIsLoading] = useState(false);
  const [returningId, setReturningId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);

  const loadReservations = useCallback(async () => {
    if (!isAuthenticated) {
      setReservations([]);
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const response = await getReservations();
      setReservations(Array.isArray(response?.data) ? response.data : []);
    } catch (err) {
      setError(err?.message || 'Failed to load reservations.');
      setReservations([]);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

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

  const handleReturn = async reservation => {
    const reservationId = reservation.customId || reservation.id || reservation._id;
    setReturningId(reservationId);
    setError('');
    setFeedback(null);

    try {
      const result = await returnReservation(reservationId);
      setFeedback({
        type: 'success',
        message: result?.message || `${reservation.resourceName} returned successfully.`
      });
      await loadReservations();
    } catch (err) {
      setError(err?.message || 'Unable to return reservation.');
    } finally {
      setReturningId(null);
    }
  };

  const handleDelete = async reservation => {
    const reservationId = reservation.customId || reservation.id || reservation._id;
    setDeletingId(reservationId);
    setError('');
    setFeedback(null);

    try {
      const result = await deleteReservation(reservationId);
      setFeedback({
        type: 'success',
        message: result?.message || 'Reservation record deleted.'
      });
      await loadReservations();
    } catch (err) {
      setError(err?.message || 'Unable to delete reservation.');
    } finally {
      setDeletingId(null);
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
          <p className="reservation-stat-desc">Currently checked out (max 2 for users)</p>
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

      {error && (
        <StatusBanner type="error" message={error} onClose={() => setError('')} />
      )}

      <div className="reservations-toolbar">
        <div className="reservation-tabs" role="tablist" aria-label="Reservation status filter">
          {STATUS_TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`reservation-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label} ({counts[tab.id] ?? 0})
            </button>
          ))}
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={loadReservations}
          disabled={isLoading}
        >
          Refresh
        </button>
      </div>

      <ReservationList
        reservations={filteredReservations}
        isLoading={isLoading}
        returningId={returningId}
        deletingId={deletingId}
        onReturn={handleReturn}
        onDelete={handleDelete}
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
    </div>
  );
}
