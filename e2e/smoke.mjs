/**
 * End-to-end smoke test: drives a real (headless) Chrome through the main workflows.
 *
 * Prerequisites: API running with seed data (`cd server && npm run dev:memory`)
 * and the client dev server (`cd client && npm run dev`). Uses your installed Chrome.
 *
 *   cd e2e && npm install && npm test
 *
 * Screenshots are written to docs/screenshots/.
 */
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';

const BASE = process.env.BASE_URL ?? 'http://localhost:5173';
const OUT = process.argv[2] ?? new URL('../docs/screenshots', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const errors = [];
const log = (...a) => console.log('✓', ...a);

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 860 },
  deviceScaleFactor: 2,
});
const page = await ctx.newPage();
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(e.message));
const shot = (name, opts = {}) => page.screenshot({ path: `${OUT}/${name}.png`, ...opts });

try {
  // 1. Protected route redirects to login
  await page.goto(`${BASE}/incidents`);
  await page.waitForURL('**/login');
  log('unauthenticated /incidents redirects to /login');

  // 2. Client-side validation, then wrong password from server
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByText('Enter a valid email address').waitFor();
  await page.getByLabel('Email').fill('alice@example.com');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByRole('alert').getByText('Invalid email or password').waitFor();
  log('login validation + server error shown');
  await shot('login');

  // 3. Real login -> returns to originally requested page
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForURL('**/incidents');
  log('login returns to the originally requested page (/incidents)');

  // 4. Dashboard
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await page.getByText('Needs attention').waitFor();
  await page.waitForTimeout(400);
  await shot('dashboard');
  log('dashboard renders');

  // 5. List filters stay in the URL
  await page.getByRole('link', { name: 'Incidents', exact: true }).click();
  await page.getByRole('combobox', { name: 'Severity' }).selectOption('SEV2');
  await page.waitForURL(/severity=SEV2/);
  await page.getByText('2 matching').waitFor();
  await page.getByRole('combobox', { name: 'Status' }).selectOption('all');
  await page.getByText('3 matching').waitFor();
  await page.getByRole('searchbox', { name: 'Search incident titles' }).fill('webhook');
  await page.waitForURL(/q=webhook/);
  await page.getByText('1 matching').waitFor();
  log('filters (severity, status=all, debounced search) update URL and results');
  await page.goto(`${BASE}/incidents?status=all`);
  await page.getByText('10 matching').waitFor();
  await page.waitForTimeout(300);
  await shot('incidents');
  await page.goBack();
  await page.getByText('1 matching').waitFor();
  log('back button restores previous filters');

  // 6. Report a new incident (validation first)
  await page.getByRole('link', { name: '+ Report incident' }).first().click();
  await page.getByRole('button', { name: 'Report incident' }).click();
  await page.getByText('Title must be at least 5 characters').waitFor();
  log('new incident form validation');
  await page.getByLabel('Title').fill('API gateway timing out for EU users');
  await page.getByLabel('Severity').selectOption('SEV1');
  await page.getByLabel('Affected service').fill('Gateway');
  await page.getByLabel('Assignee').selectOption({ label: 'Alice Chen' });
  await page
    .getByLabel('Description')
    .fill('p95 latency at 12s for eu-west traffic since 10:20 UTC.');
  await shot('new-incident');
  await page.getByRole('button', { name: 'Report incident' }).click();
  await page.waitForURL(/\/incidents\/[a-f0-9]{24}$/);
  await page.getByRole('heading', { name: 'API gateway timing out for EU users' }).waitFor();
  log('incident created, redirected to detail page');

  // 7. Workflow: investigate -> resolve (postmortem required)
  await page.getByRole('button', { name: 'Start investigating' }).click();
  await page.getByLabel(/Note for the timeline/).fill('Looks like a bad route table in eu-west');
  await page.getByRole('button', { name: 'Start investigating' }).click();
  await page.getByRole('button', { name: 'Fix deployed, monitor' }).waitFor();
  log('status -> investigating, next actions updated');

  await page
    .getByRole('textbox', { name: 'Add an update' })
    .fill('Rolled back the route table change.');
  await page.getByRole('button', { name: 'Post update' }).click();
  await page.getByText('Rolled back the route table change.').waitFor();
  log('comment posted to timeline');

  await page.getByRole('button', { name: 'Resolve' }).click();
  await page.getByLabel(/Postmortem summary/).fill('too short');
  await page.getByRole('button', { name: 'Resolve' }).click();
  await page
    .getByText(/at least 20 characters/)
    .first()
    .waitFor();
  await page
    .getByLabel(/Postmortem summary/)
    .fill(
      'A route table change in eu-west sent traffic through a saturated NAT. Rolled back and added a canary check for route changes.',
    );
  await page.getByRole('button', { name: 'Resolve' }).click();
  await page.getByRole('heading', { name: 'Postmortem' }).waitFor();
  await page.getByRole('button', { name: 'Reopen' }).waitFor();
  log('resolve requires postmortem; resolved incident shows postmortem + Reopen');

  // 8. Permissions: Alice viewing Bob's incident she isn't on
  await page.goto(`${BASE}/incidents?status=all&q=replica`);
  await page.getByText('Database replica lag').click();
  await page.getByText('Only the reporter or assignee can change the status.').waitFor();
  const editVisible = await page.getByRole('link', { name: 'Edit' }).count();
  if (editVisible !== 0) throw new Error('Edit should be hidden for non-participants');
  log('non-participant sees no Edit/Delete/status actions');

  // 9. Edit + delete own incident
  await page.goto(`${BASE}/incidents?status=all&q=gateway`);
  await page.getByText('API gateway timing out').click();
  await page.getByRole('link', { name: 'Edit' }).click();
  await page.getByLabel('Severity').selectOption('SEV2');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.getByText('SEV2 · Major').waitFor();
  log('edit saves and returns to detail');
  await page.getByRole('button', { name: 'Delete' }).click();
  await page.getByRole('button', { name: 'Yes, delete' }).click();
  await page.waitForURL('**/incidents');
  log('delete with inline confirmation');

  // 10. 404s
  await page.goto(`${BASE}/incidents/507f1f77bcf86cd799439011`);
  await page.getByText("This incident doesn't exist or was deleted.").waitFor();
  await page.goto(`${BASE}/nope`);
  await page.getByText("We couldn't find that page.").waitFor();
  log('404 handling for missing incident and unknown route');

  // README screenshot: a seeded incident with a realistic timeline
  await page.goto(`${BASE}/incidents?status=all&q=tls`);
  await page.getByText('Full outage: expired TLS certificate').click();
  await page.getByRole('heading', { name: 'Postmortem' }).waitFor();
  await page.waitForTimeout(300);
  await shot('incident-detail', { fullPage: true });

  // 11. Mobile layout
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/`);
  await page.getByText('Needs attention').waitFor();
  await page.waitForTimeout(300);
  await shot('mobile-dashboard', { fullPage: true });
  log('mobile layout renders');

  // 12. Logout
  await page.getByRole('button', { name: 'Log out' }).click();
  await page.waitForURL('**/login');
  log('logout');
} catch (err) {
  console.error('✗ FAILED:', err.message.split('\n')[0]);
  await shot('failure', { fullPage: true });
  process.exitCode = 1;
} finally {
  const relevant = errors.filter(
    (e) => !/Failed to load resource: the server responded with a status of (400|401|404)/.test(e),
  );
  console.log(
    relevant.length
      ? `Console errors:\n  ${relevant.join('\n  ')}`
      : 'No unexpected console errors',
  );
  await browser.close();
}
