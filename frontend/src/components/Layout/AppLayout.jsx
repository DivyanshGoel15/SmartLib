import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import './Layout.css';

function getNavLinksForRole(role) {
  if (role === 'library_admin' || role === 'admin') {
    return [
      { to: '/admin', label: 'Admin Portal' },
      { to: '/manage-resources', label: 'Manage Resources' },
      { to: '/faculty', label: 'Faculty Portal' },
      { to: '/seats', label: 'Study Seats' },
      { to: '/resources', label: 'Resources' },
      { to: '/reservations', label: 'Reservations' },
    ];
  }

  if (role === 'faculty') {
    return [
      { to: '/faculty', label: 'Faculty Portal' },
      { to: '/seats', label: 'Study Seats' },
      { to: '/resources', label: 'Resources' },
      { to: '/reservations', label: 'Reservations' },
    ];
  }

  return [
    { to: '/student', label: 'Overview' },
    { to: '/seats', label: 'Study Seats' },
    { to: '/resources', label: 'Resources' },
    { to: '/reservations', label: 'Reservations' },
  ];
}

function formatRoleLabel(role) {
  if (role === 'library_admin' || role === 'admin') return 'Admin';
  if (role === 'faculty') return 'Faculty';
  return 'Student';
}

export default function AppLayout({ children }) {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = getNavLinksForRole(role);
  const homePath = getRoleHomePath(role);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="sl-shell">
      <header className="sl-topbar">
        <Link className="sl-brand" to={homePath}>
          SMARTLIB
        </Link>

        <button
          type="button"
          className="sl-menu-toggle"
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? 'Close' : 'Menu'}
        </button>

        <nav className={`sl-nav ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'active' : undefined)}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sl-user-area">
          <div className="sl-user-meta">
            <span>{user?.name || 'User'}</span>
            <span className="sl-role-tag">{formatRoleLabel(role)}</span>
          </div>
          <button type="button" className="sl-logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="sl-main">{children || <Outlet />}</main>

      <footer className="sl-page-footer">
        <div>
          <strong>SMARTLIB</strong>
          <span>UNIVERSITY LIBRARY EXPERIENCE</span>
        </div>
        <p>Smart spaces. Better access. Smarter study.</p>
      </footer>
    </div>
  );
}
