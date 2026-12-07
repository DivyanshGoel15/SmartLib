import { useState } from 'react';
import { Link } from 'react-router-dom';
import { createReservation } from '../../api/reservationsApi';
import { useAuth } from '../../context/AuthContext';
import StatusBanner from '../../components/common/StatusBanner';
import './reservations.css';

export default function ReserveModal({
  resource,
  isOpen,
  onClose,
  onSuccess = null
}) {
  const { user, isAuthenticated, role } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !resource) return null;

  const resourceId = resource.customId || resource.id || resource._id;
  const availableQuantity = Number(resource.availableQuantity ?? 0);
  const canSubmitRole = role === 'student' || role === 'faculty';

  const handleConfirmReservation = async event => {
    event.preventDefault();
    setError('');

    if (!isAuthenticated || !user) {
      setError('Please sign in before creating a reservation.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        resourceId,
        resourceName: resource.name,
        userId: String(user.id || user._id || ''),
        userName: user.name || '',
        userEmail: user.email || '',
        department: user.department || resource.department || '',
        year: user.year || '',
        userRole: user.role || role || 'student'
      };

      const result = await createReservation(payload);
      if (typeof onSuccess === 'function') {
        await onSuccess(result);
      }
      onClose();
    } catch (err) {
      setError(err?.message || 'Unable to complete reservation.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="reserve-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="reserve-modal-title">
      <div className="reserve-modal-card">
        <button
          type="button"
          className="reserve-modal-close"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Close reservation modal"
        >
          ×
        </button>

        <p className="reservations-eyebrow">CONFIRM RESERVATION</p>
        <h2 id="reserve-modal-title">{resource.name}</h2>

        <div className="reserve-modal-summary">
          <p>
            <strong>Resource ID:</strong> {resourceId}
          </p>
          <p>
            <strong>Category:</strong> {resource.type} · {resource.department}
          </p>
          <p>
            <strong>Available Copies:</strong> {availableQuantity} / {resource.totalQuantity}
          </p>
          {isAuthenticated && user && (
            <p>
              <strong>Reserving As:</strong> {user.name} ({user.role})
              {user.department ? ` · ${user.department}` : ''}
            </p>
          )}
        </div>

        {error && <StatusBanner type="error" message={error} onClose={() => setError('')} />}

        {!isAuthenticated ? (
          <div>
            <StatusBanner
              type="info"
              message="Authentication is required to reserve library resources."
            />
            <div className="reserve-modal-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <Link to="/login" className="btn-primary">
                Go to Sign In
              </Link>
            </div>
          </div>
        ) : !canSubmitRole ? (
          <div>
            <StatusBanner
              type="error"
              message="Only student and faculty accounts can create resource reservations."
            />
            <div className="reserve-modal-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirmReservation}>
            <p className="reservations-subtitle">
              Maximum 2 active resource reservations are permitted per account at a time.
            </p>
            <div className="reserve-modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={isSubmitting || availableQuantity <= 0}
              >
                {isSubmitting ? 'Reserving...' : 'Confirm Reservation'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
