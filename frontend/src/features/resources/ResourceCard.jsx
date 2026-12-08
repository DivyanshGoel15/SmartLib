import { Link } from 'react-router-dom';
import { getAvailabilityMeta, getResourceId } from './resourceUtils';

export default function ResourceCard({
  resource,
  alreadyReserved = false,
  canReserve = true,
  isAuthenticated = true,
  onReserve = null
}) {
  const {
    hasTotal,
    totalQuantity,
    hasAvailable,
    availableQuantity,
    isAvailable,
    percentage,
    progressClass
  } = getAvailabilityMeta(resource);

  const resourceCode = getResourceId(resource);
  const detailsPath = resourceCode ? `/resources/${encodeURIComponent(String(resourceCode))}` : null;

  let buttonLabel = 'Reserve Resource';
  let isDisabled = false;

  if (alreadyReserved) {
    buttonLabel = 'Already Reserved';
    isDisabled = true;
  } else if (!hasAvailable) {
    buttonLabel = 'Availability Unverified';
    isDisabled = true;
  } else if (!isAvailable) {
    buttonLabel = 'Currently Unavailable';
    isDisabled = true;
  } else if (!isAuthenticated) {
    buttonLabel = 'Sign in to Reserve';
    isDisabled = false;
  } else if (!canReserve) {
    buttonLabel = 'Students & Faculty Only';
    isDisabled = true;
  }

  return (
    <article className="resource-card">
      <div className="resource-card-top">
        <span className="resource-type">{resource.type || 'Book'}</span>
        {resourceCode && <span className="resource-code">{resourceCode}</span>}
      </div>

      <h3>
        {detailsPath ? (
          <Link to={detailsPath} className="resource-title-link">
            {resource.name}
          </Link>
        ) : (
          resource.name
        )}
      </h3>
      <p className="resource-dept">Department: {resource.department || 'General'}</p>

      <div className="availability">
        <div className="availability-text">
          <span>Availability</span>
          <strong>
            {hasAvailable
              ? hasTotal
                ? `${availableQuantity} / ${totalQuantity} copies`
                : `${availableQuantity} available`
              : 'Unavailable'}
          </strong>
        </div>

        <div className="progress-bar" aria-hidden="true">
          <div className={`progress ${progressClass}`} style={{ width: `${percentage}%` }} />
        </div>

        <p className={`resource-status ${isAvailable ? 'available' : 'unavailable'}`}>
          {!hasAvailable
            ? 'Availability could not be verified'
            : isAvailable
              ? availableQuantity <= 2 && totalQuantity > 2
                ? `Low stock (${availableQuantity} remaining)`
                : 'Available for reservation'
              : 'Out of stock'}
        </p>

        <div className="resource-card-actions">
          {detailsPath && (
            <Link to={detailsPath} className="btn-secondary resource-details-link">
              View Details
            </Link>
          )}

          {typeof onReserve === 'function' && (
            <button
              type="button"
              className={`reserve-btn ${isDisabled ? 'disabled' : 'available'}`}
              disabled={isDisabled}
              onClick={() => onReserve(resource)}
            >
              {buttonLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
