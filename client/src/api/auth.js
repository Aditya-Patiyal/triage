import { api, unwrap } from './client.js';

export const login = (credentials) => api.post('/auth/login', credentials).then(unwrap);
export const register = (details) => api.post('/auth/register', details).then(unwrap);
export const fetchMe = () => api.get('/auth/me').then(unwrap);
