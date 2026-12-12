import request from 'supertest';
import { createApp } from '../src/app.js';
import { canTransition, STATUSES } from '../src/constants/incident.js';
import { connectTestDB, clearTestDB, closeTestDB } from './helpers/db.js';
import { registerUser, auth, createIncident, POSTMORTEM } from './helpers/factory.js';

const app = createApp();

beforeAll(connectTestDB);
afterEach(clearTestDB);
afterAll(closeTestDB);

describe('canTransition (unit)', () => {
  const allowed = [
    ['open', 'investigating'],
    ['open', 'resolved'],
    ['investigating', 'monitoring'],
    ['investigating', 'resolved'],
    ['monitoring', 'investigating'],
    ['monitoring', 'resolved'],
    ['resolved', 'open'],
  ];

  it.each(allowed)('allows %s -> %s', (from, to) => {
    expect(canTransition(from, to)).toBe(true);
  });

  it('rejects every other pair', () => {
    for (const from of STATUSES) {
      for (const to of STATUSES) {
        const isAllowed = allowed.some(([f, t]) => f === from && t === to);
        expect(canTransition(from, to)).toBe(isAllowed);
      }
    }
  });

  it('rejects unknown statuses', () => {
    expect(canTransition('open', 'exploded')).toBe(false);
    expect(canTransition('exploded', 'open')).toBe(false);
  });
});

describe('PATCH /api/incidents/:id/status', () => {
  let alice;
  let bob;
  let carol;
  let incident;

  const setStatus = (who, body) =>
    request(app).patch(`/api/incidents/${incident.id}/status`).set(auth(who.token)).send(body);
  const timeline = (who = alice) =>
    request(app).get(`/api/incidents/${incident.id}/updates`).set(auth(who.token));

  beforeEach(async () => {
    alice = await registerUser(app, { name: 'Alice' });
    bob = await registerUser(app, { name: 'Bob' });
    carol = await registerUser(app, { name: 'Carol' });
    incident = await createIncident(app, alice.token, { assignee: bob.user.id });
  });

  it('moves through a valid transition and records it on the timeline with the note', async () => {
    const res = await setStatus(bob, { status: 'investigating', note: 'Looking at deploy logs' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('investigating');

    const entries = (await timeline()).body.data;
    expect(entries.map((e) => e.type)).toEqual(['created', 'status_change']);
    expect(entries[1]).toMatchObject({
      fromStatus: 'open',
      toStatus: 'investigating',
      message: 'Looking at deploy logs',
      author: { name: 'Bob' },
    });
  });

  it('rejects a transition the workflow does not allow, and says what is allowed', async () => {
    const res = await setStatus(alice, { status: 'monitoring' });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('Cannot move an incident from "open" to "monitoring"');
    expect(res.body.error.details).toEqual({ allowed: ['investigating', 'resolved'] });
  });

  it('rejects setting the same status again', async () => {
    const res = await setStatus(alice, { status: 'open' });
    expect(res.status).toBe(409);
  });

  it('requires a postmortem of at least 20 characters to resolve', async () => {
    const missing = await setStatus(alice, { status: 'resolved' });
    expect(missing.status).toBe(400);
    expect(missing.body.error.details[0].field).toBe('postmortem');

    const tooShort = await setStatus(alice, { status: 'resolved', postmortem: 'fixed it' });
    expect(tooShort.status).toBe(400);
  });

  it('resolving stores the postmortem and resolvedAt; reopening clears resolvedAt', async () => {
    const resolved = await setStatus(alice, { status: 'resolved', postmortem: POSTMORTEM });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.postmortem).toBe(POSTMORTEM);
    expect(new Date(resolved.body.data.resolvedAt).getTime()).not.toBeNaN();

    const reopened = await setStatus(alice, { status: 'open', note: 'Errors are back' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data.resolvedAt).toBeNull();
  });

  it('a resolved incident can be reopened and the reopen is recorded on the timeline', async () => {
    await setStatus(alice, { status: 'resolved', postmortem: POSTMORTEM });

    const reopened = await setStatus(bob, { status: 'open', note: 'Errors are back after the fix' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.data.status).toBe('open');

    const entries = (await timeline()).body.data;
    expect(entries.map((e) => e.type)).toEqual(['created', 'status_change', 'status_change']);
    expect(entries[2]).toMatchObject({
      fromStatus: 'resolved',
      toStatus: 'open',
      message: 'Errors are back after the fix',
      author: { name: 'Bob' },
    });
  });

  it('only the reporter or assignee can change status', async () => {
    const res = await setStatus(carol, { status: 'investigating' });
    expect(res.status).toBe(403);
  });

  it('two simultaneous status changes: exactly one wins, the other gets 409', async () => {
    const results = await Promise.all([
      setStatus(alice, { status: 'investigating' }),
      setStatus(bob, { status: 'investigating' }),
    ]);
    const codes = results.map((r) => r.status).sort();
    expect(codes).toEqual([200, 409]);

    const statusChanges = (await timeline()).body.data.filter((e) => e.type === 'status_change');
    expect(statusChanges).toHaveLength(1);
  });
});

describe('Timeline comments', () => {
  let alice;
  let carol;
  let incident;

  beforeEach(async () => {
    alice = await registerUser(app, { name: 'Alice' });
    carol = await registerUser(app, { name: 'Carol' });
    incident = await createIncident(app, alice.token);
  });

  it('any teammate can comment; comments come back oldest first', async () => {
    const url = `/api/incidents/${incident.id}/updates`;
    const first = await request(app)
      .post(url)
      .set(auth(carol.token))
      .send({ message: 'Seeing it in EU too' });
    expect(first.status).toBe(201);
    expect(first.body.data).toMatchObject({ type: 'comment', author: { name: 'Carol' } });

    await request(app).post(url).set(auth(alice.token)).send({ message: 'Thanks, checking' });

    const res = await request(app).get(url).set(auth(alice.token));
    expect(res.body.data.map((e) => e.message)).toEqual([
      '',
      'Seeing it in EU too',
      'Thanks, checking',
    ]);
  });

  it('rejects empty comments', async () => {
    const res = await request(app)
      .post(`/api/incidents/${incident.id}/updates`)
      .set(auth(alice.token))
      .send({ message: '   ' });
    expect(res.status).toBe(400);
  });

  it('returns 404 for comments on a missing incident', async () => {
    const res = await request(app)
      .post('/api/incidents/507f1f77bcf86cd799439011/updates')
      .set(auth(alice.token))
      .send({ message: 'hello' });
    expect(res.status).toBe(404);
  });
});
