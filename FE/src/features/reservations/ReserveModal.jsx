import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createReservation, getReservations } from '../../api/reservationsApi';
import { useAuth } from '../../context/AuthContext';
import StatusBanner from '../../components/common/StatusBanner';
import './reservations.css';

function formatReservationError(err) {
  const raw = String(err?.message || '').trim();
  const status = err?.status;

  if (status === 401) {
    return 'Your session has expired. Please sign in again to reserve this resource.';
  }
  if (/maximum.*active|maximum 2 active/i.test(raw)) {
    return 'Maximum active reservations reached (2 of 2). Return an active reservation before reserving another resource.';
  }
  if (/already have this resource|duplicate/i.test(raw)) {
    return 'You already have an active reservation for this resource. Duplicate reservations are not permitted.';
  }
  if (/currently unavailable|out of stock/i.test(raw)) {
    return 'This resource is currently unavailable because all copies are checked out.';
  }
  if (status === 0) {
    return 'Network connection was lost while submitting your reservation. Verify your current reservations with the server before retrying.';
  }
  return raw || 'Unable to complete reservation.';
}

export default function ReserveModal({
  resource,
  isOpen,
  onClose,
  onSuccess = null,
  onReconcile = null,
  activeCount = 0,
  alreadyReserved = false
}) {
  const { user, isAuthenticated, role } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReconciling, setIsReconciling] = useState(false);
  const [needsReconciliation, setNeedsReconciliation] = useState(false);
  const [error, setError] = useState('');
  const [reconcileNotice, setReconcileNotice] = useState('');

  const submittingRef = useRef(false);

  const resourceId = resource ? resource.customId || resource.id || resource._id : null;

  useEffect(() => {
    setError('');
    setReconcileNotice('');
    setNeedsReconciliation(false);
    setIsSubmitting(false);
    setIsReconciling(false);
    submittingRef.current = false;
  }, [isOpen, resourceId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = event => {
      if (event.key === 'Escape' && !submittingRef.current) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !resource) return null;

  const hasAvailable =
    resource.availableQuantity !== undefined && resource.availableQuantity !== null;
  const availableQuantity = hasAvailable ? Number(resource.availableQuantity) : 0;
  const hasTotal = resource.totalQuantity !== undefined && resource.totalQuantity !== null;
  const canSubmitRole = role === 'student' || role === 'faculty';

  const handleConfirmReservation = async event => {
    event.preventDefault();
    if (submittingRef.current || needsReconciliation) return;

    setError('');
    setReconcileNotice('');

    if (!isAuthenticated || !user) {
      setError('Please sign in before creating a reservation.');
      return;
    }

    submittingRef.current = true;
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
      if (err?.status === 0) {
        setNeedsReconciliation(true);
      }
      setError(formatReservationError(err));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleVerifyWithServer = async () => {
    setIsReconciling(true);
    setError('');
    setReconcileNotice('');

    try {
      const response = await getReservations({ status: 'active' });
      const list = Array.isArray(response?.data) ? response.data : [];
      const candidateIds = [resource.customId, resource.id, resource._id]
        .filter(Boolean)
        .map(String);

      const confirmedOnServer = list.some(item =>
        [item.resourceId, item.resource]
          .filter(Boolean)
          .map(String)
          .some(val => candidateIds.includes(val))
      );

      if (typeof onReconcile === 'function') {
        await onReconcile();
      }

      if (confirmedOnServer) {
        if (typeof onSuccess === 'function') {
          await onSuccess({
            message: `${resource.name} reservation was confirmed on the server.`
          });
        }
        onClose();
        return;
      }

      setNeedsReconciliation(false);
      setReconcileNotice(
        'Server state verified: no active reservation was recorded for this resource. You may try again.'
      );
    } catch (err) {
      setError(formatReservationError(err));
    } finally {
      setIsReconciling(false);
    }
  };

  const handleBackdropClick = event => {
    if (event.target === event.currentTarget && !isSubmitting && !isReconciling) {
      onClose();
    }
  };

  return (
    <div
      className="reserve-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reserve-modal-title"
      onClick={handleBackdropClick}
    >
      <div className="reserve-modal-card">
        <button
          type="button"
          className="reserve-modal-close"
          onClick={onClose}
          disabled={isSubmitting || isReconciling}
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
            <strong>Available Copies:</strong>{' '}
            {hasAvailable
              ? hasTotal
                ? `${availableQuantity} / ${resource.totalQuantity}`
                : availableQuantity
              : 'Unverified'}
          </p>
          {isAuthenticated && user && (
            <p>
              <strong>Reserving As:</strong> {user.name} ({user.role})
              {user.department ? ` · ${user.department}` : ''}
            </p>
          )}
        </div>

        {alreadyReserved && !error && (
          <StatusBanner
            type="info"
            message="Note: Your current session shows an active reservation for this resource."
          />
        )}

        {!alreadyReserved && activeCount >= 2 && !error && (
          <StatusBanner
            type="info"
            message="Note: You currently have 2 active reservations, which is the maximum permitted."
          />
        )}

        {reconcileNotice && (
          <StatusBanner
            type="info"
            message={reconcileNotice}
            onClose={() => setReconcileNotice('')}
          />
        )}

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
                disabled={isSubmitting || isReconciling}
              >
                Cancel
              </button>

              {needsReconciliation ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleVerifyWithServer}
                  disabled={isReconciling}
                >
                  {isReconciling ? 'Verifying...' : 'Verify Reservation Status'}
                </button>
              ) : (
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isSubmitting || !hasAvailable || availableQuantity <= 0}
                >
                  {isSubmitting ? 'Reserving...' : 'Confirm Reservation'}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
