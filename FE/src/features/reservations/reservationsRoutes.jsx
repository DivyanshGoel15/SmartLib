import { Navigate, Route, Routes } from 'react-router-dom';
import ReservationsPage from '../../pages/reservations/ReservationsPage';

export default function ReservationsRoutes() {
  return (
    <Routes>
      <Route index element={<ReservationsPage />} />
      <Route path="*" element={<Navigate to="/reservations" replace />} />
    </Routes>
  );
}
