import { Route } from 'react-router-dom';
import ResourcesCatalogPage from './ResourcesCatalogPage';

export const resourcesRoutePaths = {
  catalog: '/resources',
  manage: '/manage-resources'
};

export const resourcesRoutes = [
  {
    path: resourcesRoutePaths.catalog,
    element: <ResourcesCatalogPage />
  }
];

export function renderResourcesRoutes() {
  return resourcesRoutes.map(route => (
    <Route key={route.path} path={route.path} element={route.element} />
  ));
}

export default resourcesRoutes;
