import { Route } from 'react-router-dom';
import ReservationsPage from './ReservationsPage';

export const reservationsRoutePaths = {
  reservations: '/reservations'
};

export const reservationsRoutes = [
  {
    path: reservationsRoutePaths.reservations,
    element: <ReservationsPage />
  }
];

export function renderReservationsRoutes() {
  return reservationsRoutes.map(route => (
    <Route key={route.path} path={route.path} element={route.element} />
  ));
}

export default reservationsRoutes;
