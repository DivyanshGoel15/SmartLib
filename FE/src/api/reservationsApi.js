import apiClient from './client.js';

function sanitizeReservationFilters(filters = {}) {
  const params = {};
  if (filters.userId) {
    params.userId = String(filters.userId).trim();
  }
  if (filters.status && filters.status !== 'all') {
    params.status = filters.status;
  }
  if (filters.resourceId) {
    params.resourceId = String(filters.resourceId).trim();
  }
  return params;
}

export async function getReservations(filters = {}) {
  return apiClient.get('/reservations', {
    params: sanitizeReservationFilters(filters)
  });
}

export async function getReservationById(id) {
  if (!id) {
    throw new Error('Reservation ID is required.');
  }
  return apiClient.get(`/reservations/${encodeURIComponent(String(id))}`);
}

export async function createReservation(payload) {
  if (!payload || !payload.resourceId) {
    throw new Error('Resource ID is required to create a reservation.');
  }
  return apiClient.post('/reservations', payload);
}

export async function returnReservation(id) {
  if (!id) {
    throw new Error('Reservation ID is required.');
  }
  return apiClient.post(`/reservations/${encodeURIComponent(String(id))}/return`);
}

export async function cancelReservation(id) {
  if (!id) {
    throw new Error('Reservation ID is required.');
  }
  return apiClient.patch(`/reservations/${encodeURIComponent(String(id))}`, {
    status: 'cancelled'
  });
}

export async function deleteReservation(id) {
  if (!id) {
    throw new Error('Reservation ID is required.');
  }
  return apiClient.delete(`/reservations/${encodeURIComponent(String(id))}`);
}

export const reservationsApi = {
  getReservations,
  getReservationById,
  createReservation,
  returnReservation,
  cancelReservation,
  deleteReservation
};

export default reservationsApi;
