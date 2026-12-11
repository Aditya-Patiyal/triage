import request from 'supertest';

let counter = 0;

/** Registers a fresh user through the real API and returns { user, token }. */
export async function registerUser(app, overrides = {}) {
  counter += 1;
  const payload = {
    name: `Test User ${counter}`,
    email: `user${counter}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await request(app).post('/api/auth/register').send(payload);
  if (res.status !== 201) throw new Error(`registerUser failed: ${JSON.stringify(res.body)}`);
  return res.body.data;
}

export const auth = (token) => ({ Authorization: `Bearer ${token}` });

export const validIncident = (overrides = {}) => ({
  title: 'Checkout API returning 500s',
  description: 'Error rate on /checkout jumped to 30% after the 14:00 deploy.',
  severity: 'SEV2',
  service: 'payments',
  ...overrides,
});

/** Creates an incident through the API and returns the response body's data. */
export async function createIncident(app, token, overrides = {}) {
  const res = await request(app)
    .post('/api/incidents')
    .set(auth(token))
    .send(validIncident(overrides));
  if (res.status !== 201) throw new Error(`createIncident failed: ${JSON.stringify(res.body)}`);
  return res.body.data;
}

export const POSTMORTEM =
  'Root cause: bad config pushed in deploy 1423. Rolled back and added a config lint step.';
