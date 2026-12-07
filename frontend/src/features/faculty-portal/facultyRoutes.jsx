import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import FacultyPortalPage from './FacultyPortalPage';

export const FACULTY_ALLOWED_ROLES = ['faculty', 'library_admin', 'admin'];

export default function FacultyRoutes() {
  return (
    <Routes>
      <Route element={<ProtectedRoute allowedRoles={FACULTY_ALLOWED_ROLES} />}>
        <Route index element={<FacultyPortalPage />} />
        <Route path="*" element={<Navigate to="/faculty" replace />} />
      </Route>
    </Routes>
  );
}
