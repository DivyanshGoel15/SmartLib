import { Navigate, Route, Routes } from 'react-router-dom';
import ResourcesCatalogPage from './ResourcesCatalogPage';
import ResourceManagerPage from './ResourceManagerPage';

export const resourcesRoutePaths = {
  catalog: '/resources',
  manage: '/manage-resources',
};

export const resourcesRoutes = [
  {
    path: resourcesRoutePaths.catalog,
    element: <ResourcesCatalogPage />,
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
      <Route index element={<ResourcesCatalogPage />} />
      <Route path="*" element={<Navigate to="/resources" replace />} />
    </Routes>
  );
}
