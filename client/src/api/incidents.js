import { api, unwrap } from './client.js';

/** Drops empty values so the URL stays clean (?status=active instead of ?status=active&q=). */
const cleanParams = (params) =>
  Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v != null && v !== false),
  );

/** Returns { items, meta } for the list page. */
export const listIncidents = (params = {}) =>
  api
    .get('/incidents', { params: cleanParams(params) })
    .then((res) => ({ items: res.data.data, meta: res.data.meta }));

export const getIncident = (id) => api.get(`/incidents/${id}`).then(unwrap);
export const createIncident = (body) => api.post('/incidents', body).then(unwrap);
export const updateIncident = (id, body) => api.patch(`/incidents/${id}`, body).then(unwrap);
export const deleteIncident = (id) => api.delete(`/incidents/${id}`).then(unwrap);
export const changeStatus = (id, body) => api.patch(`/incidents/${id}/status`, body).then(unwrap);

export const listUpdates = (id) => api.get(`/incidents/${id}/updates`).then(unwrap);
export const addComment = (id, message) =>
  api.post(`/incidents/${id}/updates`, { message }).then(unwrap);

export const getStats = () => api.get('/stats').then(unwrap);
export const listUsers = () => api.get('/users').then(unwrap);
