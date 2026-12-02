import { NavLink } from 'react-router-dom';
import './Layout.css';

export default function Layout({
  children,
  user = null,
  role = null,
  isAuthenticated = false,
  isAdmin = false,
  onLogout = null
}) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <NavLink className="brand" to="/">
          SMARTLIB
        </NavLink>

        <nav className="topbar-nav" aria-label="Primary Navigation">
          <NavLink to="/" end>
            Home
          </NavLink>
          <NavLink to="/seats">Study Seats</NavLink>
          <NavLink to="/resources">Resources</NavLink>
          <NavLink to="/reservations">Reservations</NavLink>
          {isAdmin && <NavLink to="/manage-resources">Manage Resources</NavLink>}
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
          {role === 'faculty' && <NavLink to="/faculty">Faculty</NavLink>}
        </nav>

        <div className="user-area">
          {isAuthenticated && user ? (
            <>
              <span className="user-badge">
                <span>{user.name || user.email || 'Signed-in User'}</span>
                {role && <span className="role-pill">{role}</span>}
              </span>
              {typeof onLogout === 'function' && (
                <button type="button" className="topbar-btn" onClick={onLogout}>
                  Logout
                </button>
              )}
            </>
          ) : (
            <NavLink to="/login" className="topbar-btn">
              Sign In
            </NavLink>
          )}
        </div>
      </header>

      <main className="app-main">{children}</main>

      <footer className="page-footer">
        <div className="page-footer-brand">
          <strong>SMARTLIB</strong>
          <span>UNIVERSITY LIBRARY EXPERIENCE</span>
        </div>
        <p>Smart spaces. Better access. Smarter study.</p>
      </footer>
    </div>
  );
}
