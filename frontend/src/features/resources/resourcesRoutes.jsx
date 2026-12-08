import { Navigate, Route, Routes } from 'react-router-dom';
import ResourcesPage from '../../pages/resources/ResourcesPage';
import ResourceDetails from './ResourceDetails';
import ResourceManagerPage from '../../pages/resources/ResourceManagerPage';

export const resourcesRoutePaths = {
  catalog: '/resources',
  details: '/resources/:id',
  manage: '/manage-resources',
};

export const resourcesRoutes = [
  {
    path: resourcesRoutePaths.catalog,
    element: <ResourcesPage />,
  },
  {
    path: resourcesRoutePaths.details,
    element: <ResourceDetails />,
  },
  {
    path: resourcesRoutePaths.manage,
    element: <ResourceManagerPage />,
  },
];

export function renderResourcesRoutes() {
  return resourcesRoutes.map((route) => (
    <Route key={route.path} path={route.path} element={route.element} />
  ));
}

export default function ResourcesRoutes() {
  return (
    <Routes>
      <Route index element={<ResourcesPage />} />
      <Route path=":id" element={<ResourceDetails />} />
      <Route path="*" element={<Navigate to="/resources" replace />} />
    </Routes>
  );
}
