import { User } from '../src/models/User.js';
import { Incident } from '../src/models/Incident.js';
import { IncidentUpdate } from '../src/models/IncidentUpdate.js';

export const DEMO_PASSWORD = 'password123';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const USERS = [
  { key: 'alice', name: 'Alice Chen', email: 'alice@example.com' },
  { key: 'bob', name: 'Bob Kumar', email: 'bob@example.com' },
  { key: 'carol', name: 'Carol Diaz', email: 'carol@example.com' },
  { key: 'dev', name: 'Dev Mehta', email: 'dev@example.com' },
];

/**
 * Each incident: `ago` = when it was reported, `steps` = status changes
 * as [minutesAfterReport, toStatus, author, note], `comments` likewise.
 */
const INCIDENTS = [
  {
    title: 'Checkout API returning 500s',
    description:
      'Error rate on POST /checkout jumped from 0.1% to 30% right after the 14:00 deploy. Customers cannot complete orders.',
    severity: 'SEV1',
    service: 'payments',
    reporter: 'alice',
    assignee: 'bob',
    ago: 45 * MIN,
    steps: [[5, 'investigating', 'bob', 'Rolling back deploy #1423 while I look at the diff.']],
    comments: [[15, 'carol', 'EU customers are affected too, support is getting tickets.']],
  },
  {
    title: 'Database replica lag above 30 seconds',
    description:
      'Read replica db-replica-2 is lagging behind the primary by 30-45s. Dashboards show stale order data.',
    severity: 'SEV2',
    service: 'database',
    reporter: 'bob',
    assignee: 'carol',
    ago: 3 * HOUR,
    steps: [
      [10, 'investigating', 'carol', 'Heavy analytics query running on the replica.'],
      [
        70,
        'monitoring',
        'carol',
        'Killed the query and moved analytics to a dedicated replica. Lag back to <1s, watching it.',
      ],
    ],
    comments: [],
  },
  {
    title: 'Memory leak in background worker',
    description:
      'Worker pods are OOM-killed every ~2 hours. Memory grows linearly while processing the image-resize queue.',
    severity: 'SEV2',
    service: 'workers',
    reporter: 'dev',
    assignee: 'dev',
    ago: 5 * HOUR,
    steps: [[20, 'investigating', 'dev', 'Taking heap snapshots on one pod.']],
    comments: [[90, 'alice', 'Might be the sharp upgrade from last week?']],
  },
  {
    title: 'Search results missing newly added products',
    description:
      'Products created in the last 2 hours do not appear in search. Indexer job may be stuck.',
    severity: 'SEV3',
    service: 'search',
    reporter: 'dev',
    assignee: 'alice',
    ago: 2 * HOUR,
    steps: [],
    comments: [],
  },
  {
    title: 'Login page slow on mobile',
    description:
      'Several users report the login page takes 8-10 seconds to load on 4G connections.',
    severity: 'SEV3',
    service: 'auth',
    reporter: 'carol',
    assignee: null,
    ago: 20 * MIN,
    steps: [],
    comments: [],
  },
  {
    title: 'Typo in pricing page headline',
    description: '"Anual plan" should be "Annual plan" on the pricing page hero section.',
    severity: 'SEV4',
    service: 'web',
    reporter: 'alice',
    assignee: null,
    ago: 1 * DAY,
    steps: [],
    comments: [],
  },
  {
    title: 'Full outage: expired TLS certificate',
    description:
      'All HTTPS traffic failing with certificate errors. The wildcard certificate expired at 03:00 UTC.',
    severity: 'SEV1',
    service: 'edge',
    reporter: 'bob',
    assignee: 'bob',
    ago: 6 * DAY,
    steps: [
      [3, 'investigating', 'bob', 'Cert expired. Auto-renewal job has been failing silently.'],
      [30, 'monitoring', 'bob', 'Manually renewed and deployed. Traffic recovering.'],
      [42, 'resolved', 'bob', ''],
    ],
    postmortem:
      'Root cause: the certificate auto-renewal cron had been failing for 3 weeks because its API token expired, and failures were not alerted on. Fix: renewed manually, rotated the token, and added an alert when any certificate is within 14 days of expiry.',
    comments: [[10, 'alice', 'Status page updated.']],
  },
  {
    title: 'Payment webhook retries flooding the queue',
    description:
      'Payment provider is retrying webhooks aggressively; queue depth at 200k and climbing.',
    severity: 'SEV2',
    service: 'payments',
    reporter: 'carol',
    assignee: 'alice',
    ago: 3 * DAY,
    steps: [
      [15, 'investigating', 'alice', ''],
      [95, 'resolved', 'alice', 'Queue drained.'],
    ],
    postmortem:
      'Our webhook endpoint returned 500 for duplicate events instead of 200, so the provider kept retrying. Fix: made the handler idempotent (dedupe on event id) and return 200 for already-processed events.',
    comments: [],
  },
  {
    title: 'Image uploads failing intermittently',
    description: 'About 5% of image uploads fail with a timeout error from the storage service.',
    severity: 'SEV3',
    service: 'media',
    reporter: 'dev',
    assignee: 'carol',
    ago: 2 * DAY,
    steps: [
      [60, 'investigating', 'carol', ''],
      [180, 'monitoring', 'carol', 'Raised upload timeout and enabled multipart for files > 5MB.'],
      [240, 'resolved', 'carol', ''],
    ],
    postmortem:
      'Large uploads were hitting a 10s timeout. Increased the timeout to 60s and switched files over 5MB to multipart uploads. Error rate back to 0.01%.',
    comments: [],
  },
  {
    title: 'Email notifications delayed',
    description: 'Password-reset and order-confirmation emails arriving 30+ minutes late.',
    severity: 'SEV4',
    service: 'notifications',
    reporter: 'alice',
    assignee: 'dev',
    ago: 5 * DAY,
    steps: [
      [120, 'investigating', 'dev', ''],
      [26 * 60, 'resolved', 'dev', ''],
    ],
    postmortem:
      'Email provider was throttling us after we exceeded our plan limit. Upgraded the plan and added a daily volume alert at 80% of the limit.',
    comments: [],
  },
];

/** Wipes the incidents/users collections and inserts realistic demo data. */
export async function seedDatabase() {
  await Promise.all([User.deleteMany({}), Incident.deleteMany({}), IncidentUpdate.deleteMany({})]);

  // User.create (not insertMany) so the pre-save hook hashes each password.
  const users = {};
  for (const u of USERS) {
    users[u.key] = await User.create({ name: u.name, email: u.email, password: DEMO_PASSWORD });
  }

  const now = Date.now();
  for (const spec of INCIDENTS) {
    const createdAt = new Date(now - spec.ago);
    const at = (minutes) => new Date(createdAt.getTime() + minutes * MIN);
    const lastStep = spec.steps.at(-1);
    const status = lastStep ? lastStep[1] : 'open';

    // insertMany with timestamps:false lets us set historical createdAt values.
    const [incident] = await Incident.insertMany(
      [
        {
          title: spec.title,
          description: spec.description,
          severity: spec.severity,
          service: spec.service,
          status,
          reporter: users[spec.reporter]._id,
          assignee: spec.assignee ? users[spec.assignee]._id : null,
          postmortem: status === 'resolved' ? spec.postmortem : '',
          resolvedAt: status === 'resolved' ? at(lastStep[0]) : null,
          createdAt,
          updatedAt: lastStep ? at(lastStep[0]) : createdAt,
        },
      ],
      { timestamps: false },
    );

    const entries = [
      { type: 'created', author: spec.reporter, toStatus: 'open', minutes: 0, message: '' },
    ];
    let previous = 'open';
    for (const [minutes, toStatus, author, note] of spec.steps) {
      entries.push({
        type: 'status_change',
        author,
        fromStatus: previous,
        toStatus,
        minutes,
        message: note,
      });
      previous = toStatus;
    }
    for (const [minutes, author, message] of spec.comments) {
      entries.push({ type: 'comment', author, minutes, message });
    }

    await IncidentUpdate.insertMany(
      entries.map(({ minutes, author, ...e }) => ({
        ...e,
        incident: incident._id,
        author: users[author]._id,
        createdAt: at(minutes),
      })),
      { timestamps: false },
    );
  }

  return { users: USERS.length, incidents: INCIDENTS.length };
}
