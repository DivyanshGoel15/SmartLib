import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import SeatMapPage from './SeatMapPage';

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
        <Route index element={<SeatMapPage />} />
        <Route path="*" element={<Navigate to="/seats" replace />} />
      </Route>
    </Routes>
  );
}
