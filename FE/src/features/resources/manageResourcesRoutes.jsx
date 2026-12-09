import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../../components/common/ProtectedRoute';
import ResourceManagerPage from '../../pages/resources/ResourceManagerPage';

export default function ManageResourcesRoutes() {
  return (
    <Routes>
      <Route
        element={<ProtectedRoute allowedRoles={['library_admin', 'admin']} />}
      >
        <Route index element={<ResourceManagerPage />} />
        <Route path="*" element={<Navigate to="/manage-resources" replace />} />
      </Route>
    </Routes>
  );
}
