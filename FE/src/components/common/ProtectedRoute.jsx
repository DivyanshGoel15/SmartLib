import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getRoleHomePath, isRoleAllowed, useAuth } from '../../context/AuthContext';
import LoadingState from '../feedback/LoadingState';

/**
 * Guards routes requiring authentication and (optionally) specific roles.
 * - While auth restoration is in progress: renders LoadingState (no flash-redirect).
 * - Unauthenticated: redirects to /login preserving intended location in state.from.
 * - Wrong role: redirects to the user's own role home (/student, /faculty, or /admin).
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingState message="Restoring your SmartLib session..." fullScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !isRoleAllowed(role, allowedRoles)) {
    return <Navigate to={getRoleHomePath(role)} replace />;
  }

  return children || <Outlet />;
}
