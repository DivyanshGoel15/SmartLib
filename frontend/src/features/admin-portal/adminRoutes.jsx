import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import AdminDashboardPage from '../../pages/admin/AdminDashboardPage';

export const ADMIN_ALLOWED_ROLES = ['library_admin', 'admin'];

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<ProtectedRoute allowedRoles={ADMIN_ALLOWED_ROLES} />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
