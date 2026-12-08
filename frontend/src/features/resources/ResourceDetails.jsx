import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getResourceById } from '../../api/resourcesApi';
import { getReservations } from '../../api/reservationsApi';
import { useAuth } from '../../context/AuthContext';
import LoadingState from '../../components/common/LoadingState';
import EmptyState from '../../components/common/EmptyState';
import ErrorMessage from '../../components/common/ErrorMessage';
import StatusBanner from '../../components/common/StatusBanner';
import ReserveModal from '../reservations/ReserveModal';
import './resources.css';

function formatTimestamp(value) {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString();
}

export default function ResourceDetails() {
  const { id } = useParams();
  const { isAuthenticated, isAdmin, role } = useAuth();

  const [resource, setResource] = useState(null);
  const [activeReservations, setActiveReservations] = useState([]);
  const [reservationsNotice, setReservationsNotice] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [isReserveOpen, setIsReserveOpen] = useState(false);

  const requestCounterRef = useRef(0);

  const loadResourceDetails = useCallback(async () => {
    const requestId = ++requestCounterRef.current;
    setIsLoading(true);
    setError('');
    setIsNotFound(false);

    try {
      const response = await getResourceById(id);
      if (requestId !== requestCounterRef.current) return;
      const item = response?.data || null;
      if (!item) {
        setIsNotFound(true);
        setResource(null);
      } else {
        setResource(item);
      }
    } catch (err) {
      if (requestId !== requestCounterRef.current) return;
      if (err?.status === 404) {
        setIsNotFound(true);
        setResource(null);
      } else {
        setError(err?.message || 'Unable to load resource details.');
      }
    } finally {
      if (requestId === requestCounterRef.current) {
        setIsLoading(false);
      }
    }
  }, [id]);

  const loadActiveReservations = useCallback(async () => {
    if (!isAuthenticated) {
      setActiveReservations([]);
      setReservationsNotice('');
      return;
    }

    try {
      const response = await getReservations({ status: 'active' });
      setActiveReservations(Array.isArray(response?.data) ? response.data : []);
      setReservationsNotice('');
    } catch {
      setActiveReservations([]);
      setReservationsNotice('Live active reservation count could not be verified.');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadResourceDetails();
  }, [loadResourceDetails]);

  useEffect(() => {
    loadActiveReservations();
  }, [loadActiveReservations]);

  const alreadyReserved = useMemo(() => {
    if (!resource) return false;
    const candidateIds = [resource.customId, resource.id, resource._id]
      .filter(Boolean)
      .map(String);
    return activeReservations.some(item =>
      [item.resourceId, item.resource]
        .filter(Boolean)
        .map(String)
        .some(val => candidateIds.includes(val))
    );
  }, [resource, activeReservations]);

  const canReserve = isAuthenticated && (role === 'student' || role === 'faculty');

  const handleReservationSuccess = async result => {
    setFeedback({
      type: 'success',
      message: result?.message || 'Resource reserved successfully.'
    });
    await Promise.all([loadResourceDetails(), loadActiveReservations()]);
  };

  if (isLoading) {
    return (
      <div className="smartlib-container">
        <LoadingState message="Loading resource details..." />
      </div>
    );
  }

  if (isNotFound) {
    return (
      <div className="smartlib-container">
        <EmptyState
          title="Resource not found"
          description={`No library resource matched identifier "${id}". It may have been removed or renamed.`}
          action={
            <Link to="/resources" className="btn-primary">
              Back to Resource Catalog
            </Link>
          }
        />
      </div>
    );
  }

  if (error && !resource) {
    return (
      <div className="smartlib-container">
        <div className="resource-details-top-nav">
          <Link to="/resources" className="btn-secondary">
            ← Back to Catalog
          </Link>
        </div>
        <ErrorMessage message={error} onRetry={loadResourceDetails} />
      </div>
    );
  }

  const resourceCode = resource.customId || resource.id || resource._id;
  const hasTotal = resource.totalQuantity !== undefined && resource.totalQuantity !== null;
  const totalQuantity = hasTotal ? Number(resource.totalQuantity) : null;
  const hasAvailable =
    resource.availableQuantity !== undefined && resource.availableQuantity !== null;
  const availableQuantity = hasAvailable ? Number(resource.availableQuantity) : null;
  const issuedCopies =
    hasTotal && hasAvailable ? Math.max(0, totalQuantity - availableQuantity) : null;

  const isAvailable = availableQuantity !== null && availableQuantity > 0;
  const percentage =
    totalQuantity && totalQuantity > 0 && availableQuantity !== null
      ? Math.min(100, Math.max(0, (availableQuantity / totalQuantity) * 100))
      : 0;

  let statusLabel = 'Unavailable';
  let statusClass = 'empty';
  if (!hasAvailable) {
    statusLabel = 'Availability Unverified';
    statusClass = 'empty';
  } else if (availableQuantity === 0) {
    statusLabel = 'Out of Stock';
    statusClass = 'empty';
  } else if (totalQuantity && availableQuantity / totalQuantity <= 0.4) {
    statusLabel = 'Low Stock';
    statusClass = 'low';
  } else {
    statusLabel = 'Available';
    statusClass = 'available';
  }

  let buttonLabel = 'Reserve Resource';
  let isReserveDisabled = false;
  if (alreadyReserved) {
    buttonLabel = 'Already Reserved';
    isReserveDisabled = true;
  } else if (!hasAvailable || !isAvailable) {
    buttonLabel = 'Currently Unavailable';
    isReserveDisabled = true;
  } else if (!isAuthenticated) {
    buttonLabel = 'Sign in to Reserve';
  } else if (!canReserve) {
    buttonLabel = 'Students & Faculty Only';
    isReserveDisabled = true;
  }

  const createdLabel = formatTimestamp(resource.createdAt);
  const updatedLabel = formatTimestamp(resource.updatedAt);

  return (
    <div className="smartlib-container">
      <div className="resource-details-top-nav">
        <Link to="/resources" className="btn-secondary">
          ← Back to Catalog
        </Link>
        <div className="placeholder-links" style={{ marginTop: 0 }}>
          <Link to="/reservations" className="btn-secondary">
            My Reservations ({activeReservations.length}/2 active)
          </Link>
          {isAdmin && (
            <Link to="/manage-resources" className="btn-secondary">
              Manage Resources
            </Link>
          )}
        </div>
      </div>

      {feedback && (
        <StatusBanner
          type={feedback.type}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      {reservationsNotice && (
        <StatusBanner
          type="info"
          message={reservationsNotice}
          onClose={() => setReservationsNotice('')}
        />
      )}

      {error && <ErrorMessage message={error} onRetry={loadResourceDetails} />}

      <article className="resource-details-card">
        <header className="resource-details-header">
          <div>
            <div className="resource-details-badges">
              <span className="resource-type">{resource.type || 'Book'}</span>
              <span className={`status-badge ${statusClass}`}>{statusLabel}</span>
              {resourceCode && <span className="resource-code">{resourceCode}</span>}
            </div>
            <h1>{resource.name}</h1>
            <p className="resource-details-dept">
              Department: <strong>{resource.department || 'General'}</strong>
            </p>
          </div>

          <div className="resource-details-cta">
            <button
              type="button"
              className={`reserve-btn ${isReserveDisabled ? 'disabled' : 'available'}`}
              disabled={isReserveDisabled}
              onClick={() => setIsReserveOpen(true)}
            >
              {buttonLabel}
            </button>
          </div>
        </header>

        <section className="resource-details-stats" aria-label="Resource inventory breakdown">
          <div className="manager-stat-card">
            <span>Available Quantity</span>
            <strong>{hasAvailable ? availableQuantity : '—'}</strong>
          </div>
          <div className="manager-stat-card">
            <span>Total Quantity</span>
            <strong>{hasTotal ? totalQuantity : '—'}</strong>
          </div>
          <div className="manager-stat-card">
            <span>Issued Copies</span>
            <strong>{issuedCopies !== null ? issuedCopies : '—'}</strong>
          </div>
        </section>

        <div className="resource-details-progress">
          <div className="availability-text">
            <span>Stock Availability</span>
            <strong>
              {hasAvailable && hasTotal
                ? `${availableQuantity} of ${totalQuantity} copies available`
                : 'Availability details limited'}
            </strong>
          </div>
          <div className="progress-bar" aria-hidden="true">
            <div
              className={`progress ${availableQuantity === 0 ? 'empty' : percentage <= 40 ? 'low' : ''}`}
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        {(createdLabel || updatedLabel) && (
          <dl className="resource-details-meta">
            {createdLabel && (
              <div>
                <dt>Added to Catalog</dt>
                <dd>{createdLabel}</dd>
              </div>
            )}
            {updatedLabel && (
              <div>
                <dt>Last Updated</dt>
                <dd>{updatedLabel}</dd>
              </div>
            )}
          </dl>
        )}
      </article>

      <ReserveModal
        resource={resource}
        isOpen={isReserveOpen}
        activeCount={activeReservations.length}
        alreadyReserved={alreadyReserved}
        onClose={() => setIsReserveOpen(false)}
        onSuccess={handleReservationSuccess}
        onReconcile={loadActiveReservations}
      />
    </div>
  );
}
