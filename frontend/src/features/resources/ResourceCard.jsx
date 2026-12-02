export default function ResourceCard({
  resource,
  alreadyReserved = false,
  canReserve = true,
  onReserve = null
}) {
  const totalQuantity = Number(resource.totalQuantity ?? 0);
  const availableQuantity = Number(resource.availableQuantity ?? 0);
  const percentage = totalQuantity > 0 ? Math.min(100, (availableQuantity / totalQuantity) * 100) : 0;

  let progressClass = '';
  if (availableQuantity === 0) {
    progressClass = 'empty';
  } else if (percentage <= 40) {
    progressClass = 'low';
  }

  const isAvailable = availableQuantity > 0;
  const resourceCode = resource.customId || resource.id || resource._id;

  let buttonLabel = 'Reserve Resource';
  let isDisabled = false;

  if (alreadyReserved) {
    buttonLabel = 'Already Reserved';
    isDisabled = true;
  } else if (!isAvailable) {
    buttonLabel = 'Currently Unavailable';
    isDisabled = true;
  } else if (!canReserve) {
    buttonLabel = 'Sign in as Student / Faculty to Reserve';
  }

  return (
    <article className="resource-card">
      <div className="resource-card-top">
        <span className="resource-type">{resource.type || 'Book'}</span>
        {resourceCode && <span className="resource-code">{resourceCode}</span>}
      </div>

      <h3>{resource.name}</h3>
      <p className="resource-dept">Department: {resource.department}</p>

      <div className="availability">
        <div className="availability-text">
          <span>Availability</span>
          <strong>
            {availableQuantity} / {totalQuantity} copies
          </strong>
        </div>

        <div className="progress-bar" aria-hidden="true">
          <div className={`progress ${progressClass}`} style={{ width: `${percentage}%` }} />
        </div>

        <p className={`resource-status ${isAvailable ? 'available' : 'unavailable'}`}>
          {isAvailable ? 'Available for reservation' : 'Out of stock'}
        </p>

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
    </article>
  );
}
