import axios from 'axios';

export const TOKEN_KEY = 'triage_token';

/** Fired when the API rejects our token, so the AuthProvider can log the user out. */
export const UNAUTHORIZED_EVENT = 'triage:unauthorized';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15_000,
});

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 on any authenticated call means the session is gone (expired / user deleted).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthAttempt =
      error.config?.url?.startsWith('/auth/login') ||
      error.config?.url?.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthAttempt) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** Unwraps the server's `{ success, data, meta }` envelope. */
export const unwrap = (response) => response.data.data;

/** A human-readable message for any error thrown by an API call. */
export function getErrorMessage(error) {
  if (error?.response?.data?.error?.message) return error.response.data.error.message;
  if (error?.code === 'ECONNABORTED')
    return 'The server took too long to respond. Please try again.';
  if (error?.request && !error?.response) return 'Cannot reach the server. Check your connection.';
  return error?.message || 'Something went wrong';
}

/** Server validation errors as { fieldName: message }, for showing under form inputs. */
export function getFieldErrors(error) {
  const details = error?.response?.data?.error?.details;
  if (!Array.isArray(details)) return {};
  return Object.fromEntries(details.map((d) => [d.field, d.message]));
}
