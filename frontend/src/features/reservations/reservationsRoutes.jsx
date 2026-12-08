import { Navigate, Route, Routes } from 'react-router-dom';
import ReservationsPage from '../../pages/reservations/ReservationsPage';

export const reservationsRoutePaths = {
  reservations: '/reservations',
};

export const reservationsRoutes = [
  {
    path: reservationsRoutePaths.reservations,
    element: <ReservationsPage />,
  },
];

export function renderReservationsRoutes() {
  return reservationsRoutes.map((route) => (
    <Route key={route.path} path={route.path} element={route.element} />
  ));
}

export default function ReservationsRoutes() {
  return (
    <Routes>
      <Route index element={<ReservationsPage />} />
      <Route path="*" element={<Navigate to="/reservations" replace />} />
    </Routes>
  );
}
