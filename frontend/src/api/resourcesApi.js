import apiClient from './client.js';

export const ALLOWED_RESOURCE_TYPES = ['Book', 'Equipment'];

function sanitizeResourceFilters(filters = {}) {
  const params = {};
  if (filters.type && filters.type !== 'All') {
    params.type = filters.type;
  }
  if (filters.department && filters.department !== 'All') {
    params.department = filters.department;
  }
  if (filters.search && filters.search.trim()) {
    params.search = filters.search.trim();
  }
  return params;
}

export async function getResources(filters = {}) {
  return apiClient.get('/resources', {
    params: sanitizeResourceFilters(filters)
  });
}

export async function getResourceById(id) {
  if (!id) {
    throw new Error('Resource ID is required.');
  }
  return apiClient.get(`/resources/${encodeURIComponent(String(id))}`);
}

export async function createResource(payload) {
  return apiClient.post('/resources', payload);
}

export async function updateResource(id, payload, { method = 'PUT' } = {}) {
  if (!id) {
    throw new Error('Resource ID is required.');
  }
  const encodedId = encodeURIComponent(String(id));
  if (String(method).toUpperCase() === 'PATCH') {
    return apiClient.patch(`/resources/${encodedId}`, payload);
  }
  return apiClient.put(`/resources/${encodedId}`, payload);
}

export async function patchResource(id, payload) {
  return updateResource(id, payload, { method: 'PATCH' });
}

export async function deleteResource(id) {
  if (!id) {
    throw new Error('Resource ID is required.');
  }
  return apiClient.delete(`/resources/${encodeURIComponent(String(id))}`);
}

export const resourcesApi = {
  getResources,
  getResourceById,
  createResource,
  updateResource,
  patchResource,
  deleteResource
};

export default resourcesApi;
