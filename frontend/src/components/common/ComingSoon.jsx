import { Link } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import './common.css';

export default function ComingSoon({
  title = 'Module Coming Soon',
  description = 'This SmartLib feature module is not available yet. Once the corresponding feature routes are added, it will appear here automatically.',
}) {
  const { isAuthenticated, role } = useAuth();
  const homePath = isAuthenticated ? getRoleHomePath(role) : '/';

  return (
    <section className="sl-coming-soon">
      <p className="eyebrow">SMARTLIB / MODULE SLOT</p>
      <h1>{title}</h1>
      <p>{description}</p>
      <Link to={homePath} className="sl-primary-link">
        Return to workspace <span>→</span>
      </Link>
    </section>
  );
}
