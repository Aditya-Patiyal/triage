import { SEVERITIES } from './constants.js';

// Client-side checks mirror the server's Zod rules so users get instant feedback.
// The server still validates everything; these never replace it.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SERVICE_RE = /^[a-z0-9][a-z0-9-_ ]*$/;

export function validateIncident(values) {
  const errors = {};
  const title = values.title.trim();
  const description = values.description.trim();
  const service = values.service.trim().toLowerCase();

  if (title.length < 5) errors.title = 'Title must be at least 5 characters';
  else if (title.length > 120) errors.title = 'Title must be at most 120 characters';

  if (description.length < 10) errors.description = 'Description must be at least 10 characters';
  else if (description.length > 5000)
    errors.description = 'Description must be at most 5000 characters';

  if (!SEVERITIES.includes(values.severity)) errors.severity = 'Choose a severity';

  if (service.length < 2) errors.service = 'Service must be at least 2 characters';
  else if (service.length > 50) errors.service = 'Service must be at most 50 characters';
  else if (!SERVICE_RE.test(service)) errors.service = 'Use only letters, numbers, spaces, - and _';

  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister({ name, email, password }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (password.length > 72) errors.password = 'Password must be at most 72 characters';
  return errors;
}
