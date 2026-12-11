import { validateIncident, validateRegister } from './validation.js';

const valid = {
  title: 'Checkout API returning 500s',
  description: 'Error rate jumped to 30% after deploy',
  severity: 'SEV2',
  service: 'payments',
};

describe('validateIncident', () => {
  it('accepts a valid incident', () => {
    expect(validateIncident(valid)).toEqual({});
  });

  it('flags each invalid field with a message', () => {
    const errors = validateIncident({
      title: ' ab ',
      description: 'short',
      severity: 'SEV9',
      service: '!',
    });
    expect(Object.keys(errors).sort()).toEqual(['description', 'service', 'severity', 'title']);
  });

  it('trims before measuring length', () => {
    expect(validateIncident({ ...valid, title: '    abcd    ' }).title).toBeDefined();
  });

  it('accepts mixed-case service names (they are lowercased on submit)', () => {
    expect(validateIncident({ ...valid, service: 'Payments-API' })).toEqual({});
  });
});

describe('validateRegister', () => {
  it('requires a name, a valid email and an 8+ character password', () => {
    expect(validateRegister({ name: 'A', email: 'nope', password: '123' })).toEqual({
      name: expect.any(String),
      email: expect.any(String),
      password: expect.any(String),
    });
    expect(
      validateRegister({ name: 'Asha', email: 'asha@example.com', password: 'longenough' }),
    ).toEqual({});
  });
});
