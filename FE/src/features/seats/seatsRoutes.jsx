import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import SeatsPage from '../../pages/seats/SeatsPage';

export const SEATS_ALLOWED_ROLES = [
  'student',
  'faculty',
  'library_admin',
  'admin',
];

export default function SeatsRoutes() {
  return (
    <Routes>
      <Route element={<ProtectedRoute allowedRoles={SEATS_ALLOWED_ROLES} />}>
        <Route index element={<SeatsPage />} />
        <Route path="*" element={<Navigate to="/seats" replace />} />
      </Route>
    </Routes>
  );
}
