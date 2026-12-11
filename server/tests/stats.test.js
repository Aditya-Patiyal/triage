import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Incident } from '../src/models/Incident.js';
import { connectTestDB, clearTestDB, closeTestDB } from './helpers/db.js';
import { registerUser, auth, createIncident, POSTMORTEM } from './helpers/factory.js';

const app = createApp();

beforeAll(connectTestDB);
afterEach(clearTestDB);
afterAll(closeTestDB);

const MINUTE = 60_000;

describe('GET /api/stats', () => {
  it('returns zeroed stats when there are no incidents', async () => {
    const { token } = await registerUser(app);
    const res = await request(app).get('/api/stats').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      total: 0,
      active: 0,
      byStatus: { open: 0, investigating: 0, monitoring: 0, resolved: 0 },
      activeBySeverity: { SEV1: 0, SEV2: 0, SEV3: 0, SEV4: 0 },
      assignedToMe: 0,
      mttrMinutes: null,
      resolvedCount: 0,
    });
  });

  it('counts by status/severity, assigned-to-me, and computes mean time to resolve', async () => {
    const alice = await registerUser(app);
    const bob = await registerUser(app);

    await createIncident(app, alice.token, { severity: 'SEV1', assignee: bob.user.id });
    const b = await createIncident(app, alice.token, { severity: 'SEV1' });
    const c = await createIncident(app, alice.token, { severity: 'SEV3' });

    // Resolve b and c through the API, then pin their timestamps to known durations
    // (30 and 90 minutes) directly in the DB so the average is deterministic: 60 min.
    for (const inc of [b, c]) {
      await request(app)
        .patch(`/api/incidents/${inc.id}/status`)
        .set(auth(alice.token))
        .send({ status: 'resolved', postmortem: POSTMORTEM });
    }
    const now = Date.now();
    await Incident.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(b.id) },
      { $set: { createdAt: new Date(now - 30 * MINUTE), resolvedAt: new Date(now) } },
    );
    await Incident.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(c.id) },
      { $set: { createdAt: new Date(now - 90 * MINUTE), resolvedAt: new Date(now) } },
    );

    const res = await request(app).get('/api/stats').set(auth(bob.token));
    expect(res.body.data).toMatchObject({
      total: 3,
      active: 1,
      byStatus: { open: 1, resolved: 2 },
      activeBySeverity: { SEV1: 1, SEV3: 0 },
      assignedToMe: 1,
      mttrMinutes: 60,
      resolvedCount: 2,
    });
  });

  it('requires authentication', async () => {
    expect((await request(app).get('/api/stats')).status).toBe(401);
  });
});

describe('GET /api/users', () => {
  it('lists teammates by name without any password data', async () => {
    const { token } = await registerUser(app, { name: 'Zed' });
    await registerUser(app, { name: 'Amy' });

    const res = await request(app).get('/api/users').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.map((u) => u.name)).toEqual(['Amy', 'Zed']);
    for (const u of res.body.data) expect(Object.keys(u).sort()).toEqual(['email', 'id', 'name']);
  });
});
