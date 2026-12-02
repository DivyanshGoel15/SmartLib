import { Link } from 'react-router-dom';
import './common.css';

export default function PlaceholderPage({ eyebrow = 'SMARTLIB', title, description }) {
  return (
    <div className="smartlib-container">
      <section className="placeholder-card">
        <p className="placeholder-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
        <div className="placeholder-links">
          <Link to="/resources" className="btn-primary">
            Browse Resources
          </Link>
          <Link to="/reservations" className="btn-secondary">
            My Reservations
          </Link>
          <Link to="/manage-resources" className="btn-secondary">
            Manage Resources
          </Link>
        </div>
      </section>
    </div>
  );
}
