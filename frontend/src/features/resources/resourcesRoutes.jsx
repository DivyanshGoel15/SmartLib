import { Navigate, Route, Routes } from 'react-router-dom';
import ResourcesPage from '../../pages/resources/ResourcesPage';
import ResourceDetails from './ResourceDetails';

export default function ResourcesRoutes() {
  return (
    <Routes>
      <Route index element={<ResourcesPage />} />
      <Route path=":id" element={<ResourceDetails />} />
      <Route path="*" element={<Navigate to="/resources" replace />} />
    </Routes>
  );
}
