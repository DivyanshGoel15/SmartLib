import { Route } from 'react-router-dom';
import ResourcesCatalogPage from './ResourcesCatalogPage';
import ResourceManagerPage from './ResourceManagerPage';

export const resourcesRoutePaths = {
  catalog: '/resources',
  manage: '/manage-resources'
};

export const resourcesRoutes = [
  {
    path: resourcesRoutePaths.catalog,
    element: <ResourcesCatalogPage />
  },
  {
    path: resourcesRoutePaths.manage,
    element: <ResourceManagerPage />
  }
];

export function renderResourcesRoutes() {
  return resourcesRoutes.map(route => (
    <Route key={route.path} path={route.path} element={route.element} />
  ));
}

export default resourcesRoutes;
