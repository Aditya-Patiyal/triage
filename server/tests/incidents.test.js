import request from 'supertest';
import { createApp } from '../src/app.js';
import { IncidentUpdate } from '../src/models/IncidentUpdate.js';
import { connectTestDB, clearTestDB, closeTestDB } from './helpers/db.js';
import { registerUser, auth, createIncident, validIncident, POSTMORTEM } from './helpers/factory.js';

const app = createApp();

beforeAll(connectTestDB);
afterEach(clearTestDB);
afterAll(closeTestDB);

let alice; // reporter
let bob; // assignee
let carol; // unrelated teammate

beforeEach(async () => {
  alice = await registerUser(app, { name: 'Alice' });
  bob = await registerUser(app, { name: 'Bob' });
  carol = await registerUser(app, { name: 'Carol' });
});

describe('POST /api/incidents', () => {
  it('creates an incident owned by the caller, normalises service and logs a timeline entry', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set(auth(alice.token))
      .send(validIncident({ service: '  Payments ', assignee: bob.user.id }));

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      status: 'open',
      service: 'payments',
      reporter: { id: alice.user.id, name: 'Alice' },
      assignee: { id: bob.user.id, name: 'Bob' },
      resolvedAt: null,
    });

    const timeline = await IncidentUpdate.find({ incident: res.body.data.id });
    expect(timeline).toHaveLength(1);
    expect(timeline[0].type).toBe('created');
  });

  it('ignores a spoofed reporter or status in the body', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set(auth(alice.token))
      .send(validIncident({ reporter: bob.user.id, status: 'resolved' }));

    expect(res.status).toBe(201);
    expect(res.body.data.reporter.id).toBe(alice.user.id);
    expect(res.body.data.status).toBe('open');
  });

  it('returns field-level errors for invalid input', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set(auth(alice.token))
      .send({ title: 'Bad', severity: 'SEV9', service: '!' });

    expect(res.status).toBe(400);
    const fields = res.body.error.details.map((d) => d.field).sort();
    expect(fields).toEqual(['description', 'service', 'severity', 'title']);
  });

  it('rejects an assignee that does not exist', async () => {
    const res = await request(app)
      .post('/api/incidents')
      .set(auth(alice.token))
      .send(validIncident({ assignee: '507f1f77bcf86cd799439011' }));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0]).toEqual({
      field: 'assignee',
      message: 'Assignee does not exist',
    });
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/incidents').send(validIncident());
    expect(res.status).toBe(401);
  });
});

describe('GET /api/incidents/:id', () => {
  it('returns the incident with per-user permissions and allowed transitions', async () => {
    const incident = await createIncident(app, alice.token, { assignee: bob.user.id });

    const asAlice = await request(app).get(`/api/incidents/${incident.id}`).set(auth(alice.token));
    expect(asAlice.status).toBe(200);
    expect(asAlice.body.data.permissions).toEqual({
      canEdit: true,
      canChangeStatus: true,
      canDelete: true,
    });
    expect(asAlice.body.data.allowedTransitions).toEqual(['investigating', 'resolved']);

    const asBob = await request(app).get(`/api/incidents/${incident.id}`).set(auth(bob.token));
    expect(asBob.body.data.permissions).toEqual({
      canEdit: true,
      canChangeStatus: true,
      canDelete: false,
    });

    const asCarol = await request(app).get(`/api/incidents/${incident.id}`).set(auth(carol.token));
    expect(asCarol.body.data.permissions).toEqual({
      canEdit: false,
      canChangeStatus: false,
      canDelete: false,
    });
  });

  it('returns 404 for a well-formed id that does not exist', async () => {
    const res = await request(app)
      .get('/api/incidents/507f1f77bcf86cd799439011')
      .set(auth(alice.token));
    expect(res.status).toBe(404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/incidents/not-an-id').set(auth(alice.token));
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('id');
  });
});

describe('GET /api/incidents (list, filter, search, paginate)', () => {
  beforeEach(async () => {
    await createIncident(app, alice.token, {
      title: 'Database CPU at 100%',
      severity: 'SEV1',
      service: 'db',
    });
    await createIncident(app, alice.token, {
      title: 'Login page slow',
      severity: 'SEV3',
      service: 'auth',
      assignee: bob.user.id,
    });
    await createIncident(app, alice.token, {
      title: 'Typo on (pricing) page',
      severity: 'SEV4',
      service: 'web',
    });
  });

  const list = (query, who = alice) =>
    request(app).get('/api/incidents').query(query).set(auth(who.token));

  it('filters by severity and service', async () => {
    expect((await list({ severity: 'SEV1' })).body.data).toHaveLength(1);
    expect((await list({ service: 'AUTH' })).body.data[0].title).toBe('Login page slow');
  });

  it('searches titles case-insensitively and treats regex characters literally', async () => {
    expect((await list({ q: 'database' })).body.data).toHaveLength(1);
    expect((await list({ q: '(pricing)' })).body.data).toHaveLength(1);
    expect((await list({ q: '.*' })).body.data).toHaveLength(0);
  });

  it('filters to incidents assigned to the current user', async () => {
    const res = await list({ assignee: 'me' }, bob);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].assignee.name).toBe('Bob');
  });

  it('filters to incidents reported by the current user, from each side', async () => {
    const bobOwn = await createIncident(app, bob.token, {
      title: 'Search results empty',
      service: 'search',
      assignee: alice.user.id,
    });
    await createIncident(app, bob.token, { title: 'Cache hit rate dropped', service: 'cache' });
    // A resolved incident must still be listed: there is no default status filter on the API.
    const resolved = await request(app)
      .patch(`/api/incidents/${bobOwn.id}/status`)
      .set(auth(bob.token))
      .send({ status: 'resolved', postmortem: POSTMORTEM });
    expect(resolved.status).toBe(200);

    const asAlice = await list({ reporter: 'me' });
    expect(asAlice.status).toBe(200);
    expect(asAlice.body.meta.total).toBe(3);
    expect(asAlice.body.data.every((i) => i.reporter.id === alice.user.id)).toBe(true);
    expect(asAlice.body.data.map((i) => i.title).sort()).toEqual([
      'Database CPU at 100%',
      'Login page slow',
      'Typo on (pricing) page',
    ]);

    const asBob = await list({ reporter: 'me' }, bob);
    expect(asBob.body.meta.total).toBe(2);
    expect(asBob.body.data.every((i) => i.reporter.id === bob.user.id)).toBe(true);
    expect(asBob.body.data.map((i) => i.title).sort()).toEqual([
      'Cache hit rate dropped',
      'Search results empty',
    ]);

    const asCarol = await list({ reporter: 'me' }, carol);
    expect(asCarol.status).toBe(200);
    expect(asCarol.body.data).toHaveLength(0);
    expect(asCarol.body.meta.total).toBe(0);
  });

  it('combines reporter=me with assignee=me as an intersection', async () => {
    await createIncident(app, bob.token, {
      title: 'Bob found and owns this',
      service: 'queue',
      assignee: bob.user.id,
    });
    await createIncident(app, bob.token, {
      title: 'Bob found, Alice owns',
      service: 'queue',
      assignee: alice.user.id,
    });

    // Each filter alone matches 2 for Bob; together only the self-assigned one.
    expect((await list({ reporter: 'me' }, bob)).body.meta.total).toBe(2);
    expect((await list({ assignee: 'me' }, bob)).body.meta.total).toBe(2);

    const both = await list({ reporter: 'me', assignee: 'me' }, bob);
    expect(both.status).toBe(200);
    expect(both.body.meta.total).toBe(1);
    expect(both.body.data[0]).toMatchObject({
      title: 'Bob found and owns this',
      reporter: { id: bob.user.id },
      assignee: { id: bob.user.id },
    });

    // Alice reports 3 and is assigned 1, but none is both.
    expect((await list({ reporter: 'me', assignee: 'me' })).body.meta.total).toBe(0);
  });

  it('rejects a reporter filter other than "me"', async () => {
    for (const reporter of ['bob', alice.user.id, 'ME']) {
      const res = await list({ reporter });
      expect(res.status).toBe(400);
      expect(res.body.error.details).toEqual([
        { field: 'reporter', message: 'Reporter filter only supports "me"' },
      ]);
    }
  });

  it('sorts by severity (most severe first)', async () => {
    const res = await list({ sort: 'severity' });
    expect(res.body.data.map((i) => i.severity)).toEqual(['SEV1', 'SEV3', 'SEV4']);
  });

  it('paginates and returns meta', async () => {
    const res = await list({ limit: 2, page: 2 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it('treats empty filter values as "not set"', async () => {
    const res = await list({ status: '', severity: '', q: '' });
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
  });

  it('rejects invalid query values', async () => {
    const res = await list({ status: 'exploded', limit: 500 });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field).sort()).toEqual(['limit', 'status']);
  });
});

describe('PATCH /api/incidents/:id', () => {
  it('lets the reporter and the assignee edit, but not other users', async () => {
    const incident = await createIncident(app, alice.token, { assignee: bob.user.id });
    const patch = (who, body) =>
      request(app).patch(`/api/incidents/${incident.id}`).set(auth(who.token)).send(body);

    expect((await patch(alice, { severity: 'SEV1' })).body.data.severity).toBe('SEV1');
    expect((await patch(bob, { title: 'Checkout fully down' })).status).toBe(200);

    const carolRes = await patch(carol, { severity: 'SEV4' });
    expect(carolRes.status).toBe(403);
  });

  it('can unassign with null', async () => {
    const incident = await createIncident(app, alice.token, { assignee: bob.user.id });
    const res = await request(app)
      .patch(`/api/incidents/${incident.id}`)
      .set(auth(alice.token))
      .send({ assignee: null });
    expect(res.body.data.assignee).toBeNull();
  });

  it('does not allow changing status through the generic edit endpoint', async () => {
    const incident = await createIncident(app, alice.token);
    const res = await request(app)
      .patch(`/api/incidents/${incident.id}`)
      .set(auth(alice.token))
      .send({ status: 'resolved' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].message).toBe('Provide at least one field to update');
  });
});

describe('DELETE /api/incidents/:id', () => {
  it('only the reporter can delete, and the timeline is removed too', async () => {
    const incident = await createIncident(app, alice.token, { assignee: bob.user.id });

    const asBob = await request(app).delete(`/api/incidents/${incident.id}`).set(auth(bob.token));
    expect(asBob.status).toBe(403);

    const asAlice = await request(app)
      .delete(`/api/incidents/${incident.id}`)
      .set(auth(alice.token));
    expect(asAlice.status).toBe(200);
    expect(await IncidentUpdate.countDocuments({ incident: incident.id })).toBe(0);

    const after = await request(app).get(`/api/incidents/${incident.id}`).set(auth(alice.token));
    expect(after.status).toBe(404);
  });
});
