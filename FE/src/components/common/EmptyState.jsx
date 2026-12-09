import './common.css';

export default function EmptyState({ title = 'Nothing to show', description = '', action = null }) {
  return (
    <div className="empty-state-box">
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action && <div className="placeholder-links">{action}</div>}
    </div>
  );
}
