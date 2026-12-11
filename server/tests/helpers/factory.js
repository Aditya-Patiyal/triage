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
