# Triage: Incident Tracker for Small Dev Teams

> When production breaks, small teams coordinate in scattered chat threads and lose the history:
> who owned it, what was tried, when it was fixed and how long it took. **Triage** gives every
> incident a single record with an enforced status workflow, a timeline of updates and a required
> postmortem, plus a dashboard with mean time to resolve.

**Live demo:** https://triage-mauve-five.vercel.app · **API health:** https://triage-api-57az.onrender.com/api/health
**Demo login:** `alice@example.com` / `password123` (also `bob@`, `carol@`, `dev@example.com`)

![Dashboard](docs/screenshots/dashboard.png)

---

## 1. Problem & Solution

| Problem                           | How Triage solves it                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------- |
| Nobody knows who owns an incident | Every incident has a reporter and an assignee; only they can change its status         |
| "Is this still happening?"        | A clear lifecycle: **Open → Investigating → Monitoring → Resolved** (with Reopen)      |
| History is lost in chat           | An automatic timeline records creation, every status change (with a note) and comments |
| Same failures repeat              | An incident **cannot be resolved without a postmortem summary**                        |
| No idea how the team is doing     | Dashboard: active incidents by severity, assigned-to-me, **mean time to resolve**      |

## 2. Features

**Accounts**

- Register / log in with JWT; passwords hashed with bcrypt; rate-limited auth endpoints
- Session restored on reload; automatic logout when the token expires

**Incidents**

- Report an incident with title, description, severity (SEV1–SEV4), affected service and optional assignee
- Edit, reassign or unassign it (reporter or assignee); delete it (reporter only, with inline confirmation)
- List with **filters kept in the URL** (shareable, back-button friendly): status / "active", severity, service, assigned-to-me, reported-by-me, debounced title search, sort (newest, oldest, most severe), pagination

**Workflow & timeline**

- Status changes are validated **on the server** against a transition map. Invalid jumps (e.g. Open → Monitoring) return `409` with the allowed options
- Resolving requires a postmortem (≥ 20 chars); reopening clears the resolved time
- **Optimistic concurrency:** if two people change the status at the same moment, one succeeds and the other gets a clear `409` ("updated by someone else") instead of silently overwriting
- Timeline of creation, status changes (with optional notes) and team comments

**Dashboard**

- Active / SEV1 / assigned-to-me / mean-time-to-resolve cards, a "needs attention" list sorted by severity, and breakdowns by severity and status. All of it comes from **one MongoDB `$facet` aggregation**

**Quality**

- Consistent API envelope, field-level validation errors shown under the matching form inputs
- Loading, empty, error and 404 states; responsive down to mobile
- 63 API tests, 28 UI tests, 17-step browser smoke test

## 3. Technologies Used

| Layer           | Tech                                                                              |
| --------------- | --------------------------------------------------------------------------------- |
| Frontend        | React 19, Vite, React Router 7, Axios, plain CSS (custom design tokens)           |
| Backend         | Node.js, Express 5                                                                |
| Database        | MongoDB (Atlas) with Mongoose 9                                                   |
| Auth & security | JWT, bcryptjs, helmet, CORS allow-list, express-rate-limit                        |
| Validation      | Zod (server), mirrored lightweight checks (client)                                |
| Testing         | Jest, Supertest, mongodb-memory-server, Vitest, React Testing Library, Playwright |
| Tooling         | oxlint, Prettier, nodemon                                                         |
| AI tooling      | Code0 VS Code extension (see §8)                                                  |

## 4. Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React SPA<br/>pages · components · hooks]
    AX[Axios client<br/>adds JWT, handles 401]
  end
  subgraph API["Express API"]
    MW[helmet · CORS · JSON limit]
    R[Routes]
    V[validate&#40;Zod&#41;]
    A[requireAuth]
    C[Controllers]
    E[Central error handler]
  end
  DB[(MongoDB<br/>users · incidents · incidentupdates)]

  UI --> AX -->|HTTPS /api| MW --> R --> A --> V --> C --> DB
  C -. throw ApiError .-> E
  V -. 400 details .-> E
```

**Request lifecycle:** `route → requireAuth → validate({ params, query, body }) → controller → sendSuccess()`.
Controllers only read validated input from `req.valid`, and simply `throw` errors. Express 5 forwards
async errors to one error handler that formats every failure as
`{ success: false, error: { message, details? } }`.

**Data model**

| Collection        | Key fields                                                                                                  | Notes                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `users`           | name, email (unique, lowercase), password (bcrypt, `select: false`)                                         | password never serialised                                                   |
| `incidents`       | title, description, severity, service, status, reporter → User, assignee → User, postmortem, resolvedAt     | compound indexes for list filters                                           |
| `incidentupdates` | incident → Incident, author → User, type (`created` / `comment` / `status_change`), from/to status, message | separate collection so long incidents don't grow one document without bound |

**Folder structure**

```
.
├── client/                 React SPA (Vite)
│   └── src/
│       ├── api/            axios instance + endpoint functions
│       ├── components/     IncidentForm, StatusActions, Timeline, filters, badges…
│       ├── context/        AuthProvider + useAuth
│       ├── hooks/          useAsync (stale-response safe data loading)
│       ├── pages/          Dashboard, Incidents, Detail, New/Edit, Auth, 404
│       └── utils/          constants, formatting, validation
├── server/                 Express REST API
│   ├── src/
│   │   ├── config/         env validation (Zod), DB connection
│   │   ├── constants/      severities, statuses, workflow transition map
│   │   ├── controllers/    request handlers
│   │   ├── middleware/     auth, validate, notFound, errorHandler
│   │   ├── models/         Mongoose schemas
│   │   ├── routes/         routers
│   │   ├── utils/          ApiError, response envelope, token, regex escape
│   │   └── validators/     Zod schemas
│   ├── scripts/            seed + in-memory dev server
│   └── tests/              Jest + Supertest
├── e2e/                    Playwright browser smoke test
└── docs/screenshots/
```

## 5. Setup & Installation

**Prerequisites:** Node.js 20+ (developed on Node 26). MongoDB Atlas is optional for local use.

```bash
git clone <repo-url> triage && cd triage
npm run install:all          # installs server/ and client/
```

### Option A: zero setup (in-memory database + demo data)

No database or `.env` needed. Data resets when you stop the server.

```bash
cd server && npm run dev:memory     # API on http://localhost:5050, seeded
```

### Option B: MongoDB Atlas

```bash
cd server
cp .env.example .env        # set MONGODB_URI and JWT_SECRET (openssl rand -hex 32)
npm run seed                # optional demo data (npm run seed -- --reset to wipe & reseed)
npm run dev
```

| Variable         | Where  | Purpose                                                   |
| ---------------- | ------ | --------------------------------------------------------- |
| `MONGODB_URI`    | server | MongoDB connection string                                 |
| `JWT_SECRET`     | server | ≥ 16 chars, signs tokens                                  |
| `JWT_EXPIRES_IN` | server | token lifetime (default `7d`)                             |
| `CLIENT_ORIGIN`  | server | comma-separated allowed origins for CORS                  |
| `PORT`           | server | default `5050` (macOS AirPlay uses 5000)                  |
| `VITE_API_URL`   | client | API base URL; defaults to `/api` (Vite proxies it in dev) |

## 6. Running the Application

```bash
# terminal 1
cd server && npm run dev:memory     # or: npm run dev (with .env)

# terminal 2
cd client && npm run dev            # http://localhost:5173
```

**Tests**

```bash
npm test                            # server (Jest) + client (Vitest)
npm run lint

# browser smoke test (needs both apps running + Chrome installed)
cd e2e && npm install && npm test
```

**Deploy:** API → Render (`render.yaml` blueprint, set `MONGODB_URI` + `CLIENT_ORIGIN`);
client → Vercel (root `client/`, env `VITE_API_URL=https://<api-host>/api`; `vercel.json` handles SPA routes).

### API Reference

All routes except `/health`, `/auth/register` and `/auth/login` need `Authorization: Bearer <token>`.

| Method | Route                        | Description                                                                                                                                    |
| ------ | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/health`                | Liveness check                                                                                                                                 |
| POST   | `/api/auth/register`         | Create account → `{ user, token }`                                                                                                             |
| POST   | `/api/auth/login`            | Log in → `{ user, token }`                                                                                                                     |
| GET    | `/api/auth/me`               | Current user                                                                                                                                   |
| GET    | `/api/incidents`             | List. Query: `status` (incl. `active`), `severity`, `service`, `q`, `assignee` (`me` or id), `reporter` (`me`), `sort`, `page`, `limit` (≤ 50) |
| POST   | `/api/incidents`             | Create                                                                                                                                         |
| GET    | `/api/incidents/:id`         | Detail + `permissions` + `allowedTransitions` for the caller                                                                                   |
| PATCH  | `/api/incidents/:id`         | Edit fields (not status). Reporter/assignee                                                                                                    |
| PATCH  | `/api/incidents/:id/status`  | `{ status, note?, postmortem? }`. Enforces the workflow                                                                                        |
| DELETE | `/api/incidents/:id`         | Delete incident + timeline. Reporter only                                                                                                      |
| GET    | `/api/incidents/:id/updates` | Timeline (oldest first)                                                                                                                        |
| POST   | `/api/incidents/:id/updates` | Comment `{ message }`                                                                                                                          |
| GET    | `/api/stats`                 | Dashboard numbers                                                                                                                              |
| GET    | `/api/users`                 | Teammates (for the assignee picker)                                                                                                            |

Status codes: `400` validation (with per-field `details`), `401` auth, `403` permission, `404` not found,
`409` duplicate email / invalid transition / concurrent update, `413` body too large, `429` rate limited.

## 7. Screenshots

| Incidents list (filters in URL)              | Incident detail (workflow, postmortem, timeline)         |
| -------------------------------------------- | -------------------------------------------------------- |
| ![Incidents](docs/screenshots/incidents.png) | ![Incident detail](docs/screenshots/incident-detail.png) |

| Report an incident                                 | Login                                | Mobile                                           |
| -------------------------------------------------- | ------------------------------------ | ------------------------------------------------ |
| ![New incident](docs/screenshots/new-incident.png) | ![Login](docs/screenshots/login.png) | ![Mobile](docs/screenshots/mobile-dashboard.png) |

## 8. AI Development Experience (Code0)

**How it was used.** Most of the app was built with Claude Code (CLI). Code0 (CodeZero AI IDE v2.3.2, Claude Opus 5.5 provider, Code-Zero agent, "asks first" mode) was then used inside VS Code for four tasks on the finished codebase: one to understand the code, one to write a test, one feature and one refactor. The prompts were drafted with Claude Code. I ran them in Code0 and approved its plans, and every change was then checked separately (full test suites, lint, build and a browser check) before it was committed. The full record, with screenshots, is in [CODE0_LOG.md](./CODE0_LOG.md).

**What worked well**

- **It reads before it writes.** Every task started with repository searches and file reads. For the test task it noticed that a reopen test already existed but never checked the timeline, so it added to that file instead of duplicating it.
- **It checks its own work.** It ran the relevant test suite or the client build after each change, and checked library details instead of assuming them (for example, that Zod 4.6.7 accepts a custom message on `z.literal`).
- **It was honest about gaps.** After the feature it said plainly that there was no test and no browser check yet, and after the refactor that no test covers `DeleteButton` directly, so passing tests don't prove the behaviour is unchanged.
- **It found real weaknesses.** Asked only to explain the status endpoint, it pointed out that only `status` is guarded by the conditional write (an assignee change between the read and the write isn't caught) and that the timeline insert sits outside a transaction. The second was already listed under Known Limitations; the first was new.
- **It delegated sensibly.** For both test tasks it had a "Test Writer" helper agent draft the cases, then checked the draft against the controller before inserting it. It trimmed two duplicate checks from that draft.

**What needed care**

- It made one change that wasn't asked for: adding `reporter: ''` to the page's `DEFAULTS`. That change was correct and necessary, because the page only reads the URL parameters listed there, and Code0 explained it.
- The "asks first" mode and its offers ("Should I add the test and then commit?") kept commits in my hands.
- Sign-in needed a second attempt: the first try timed out while the Frigga account was being created.

## 9. Specific Tasks Where Code0 Was Used

| #   | Task                                                                                                           | How Code0 helped                                                                                                                                                                                                                 | Independent verification                                                                                                         | Outcome                                                                                                                |
| --- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 1   | **Understand** the `PATCH /api/incidents/:id/status` flow and why `findOneAndUpdate` filters on the old status | Traced 5 stages with file:line links (routing → `requireAuth` → Zod validation → `changeStatus` → error handler), explained compare-and-swap with two race examples, pointed to the existing concurrency test, and listed 3 gaps | Checked each reference against the code; the concurrency test (`[200, 409]`) passes                                              | Explanation kept; "only status is guarded" noted as a known limitation ([screenshot](docs/code0/task1-understand.png)) |
| 2   | **Test:** a resolved incident can be reopened and the reopen appears on the timeline                           | Added to the existing `workflow.test.js` instead of creating a file; Alice resolves and Bob reopens, so a reopen credited to the wrong user would fail the test                                                                  | `workflow.test.js` 20/20, server lint clean                                                                                      | Kept as written ([screenshot](docs/code0/task2-test.png))                                                              |
| 3   | **Feature:** "Reported by me" filter (`reporter=me`) across validator, controller and UI                       | 4 edits copying the existing `assignee=me` pattern, including the necessary `DEFAULTS` entry. On follow-up it added 3 API tests: per-user results, combined with `assignee=me`, and bad values rejected                          | Server 63/63, client 28/28, build OK; in the browser, ticking the box sets `?reporter=me` and the list goes from 10 to Alice's 3 | Kept ([screenshot](docs/code0/task3-feature.png), [tests](docs/code0/task3b-feature-test.png))                         |
| 4   | **Refactor:** move `DeleteButton` out of `IncidentDetailPage.jsx`                                              | Moved it unchanged to `components/DeleteButton.jsx` with a named export to match the other components, and removed the three imports only it used                                                                                | Client 28/28, lint, build; the e2e "delete with inline confirmation" step passes, covering the gap Code0 pointed out             | Kept ([screenshot](docs/code0/task4-refactor.png))                                                                     |

## Testing

| Suite                            | Tool             | What it covers                                                                                                                                                                                                                              |
| -------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `server/tests/app.test.js`       | Jest + Supertest | health, JSON 404, malformed JSON, security headers                                                                                                                                                                                          |
| `server/tests/auth.test.js`      |                  | hashing, duplicate email (case-insensitive), field errors, mass-assignment ignored, same 401 for unknown email/wrong password, missing / malformed / expired / forged tokens, deleted user                                                  |
| `server/tests/incidents.test.js` |                  | create (spoofed reporter/status ignored), validation, unknown assignee, per-user permissions, 404 vs 400 ids, filters (incl. reporter=me alone and combined with assignee=me), regex-safe search, sort, pagination, edit/delete permissions |
| `server/tests/workflow.test.js`  |                  | every allowed/blocked transition (unit), postmortem rule, reopen (and its timeline entry), timeline entries, **concurrent status change → exactly one 200 and one 409**, comments                                                           |
| `server/tests/stats.test.js`     |                  | zero state, counts, MTTR with controlled timestamps, users list hides passwords                                                                                                                                                             |
| `client/src/**/*.test.js(x)`     | Vitest + RTL     | formatters, validation, IncidentForm (client + server errors), StatusActions (postmortem rule, server error), Login flow                                                                                                                    |
| `e2e/smoke.mjs`                  | Playwright       | 17 checks through the real UI: redirect-to-login, login errors, filters + URL + back button, create → investigate → comment → resolve, permissions, edit, delete, 404s, mobile, logout                                                      |

API tests run against a throwaway in-memory MongoDB (`mongodb-memory-server`), so they need no setup and never touch real data.

**Bugs found and fixed during testing**

- Port 5000 was already taken by macOS AirPlay Receiver, so requests hit the wrong server. Moved the API to 5050.
- One bad input (e.g. `service: "!"`) produced two errors for the same field; `validate()` now reports the first per field.
- The search box could lose typed characters when a slow URL update echoed back; fixed with a `DebouncedInput` that ignores its own echo.
- `express-rate-limit` default export deprecation. Switched to the named export.

## Known Limitations

- **Single workspace.** Every signed-in user sees all incidents; there are no teams, organisations or admin roles.
- **Token in `localStorage`.** Simple for a SPA, but readable by injected scripts (XSS). Production would use an httpOnly cookie, refresh tokens and server-side revocation.
- **No transaction between a status change and its timeline entry.** If the second write fails, the status changes without a timeline record. Fix: MongoDB transactions (requires a replica set, which Atlas provides).
- **Only `status` is guarded by the conditional write.** The permission check uses the incident as first read, so an assignee change between that read and the write isn't caught (found by Code0, task 1). Fix: add `assignee` to the filter, or use a version field.
- **No real-time updates.** Other people's changes appear after a refresh (WebSockets or polling would fix this).
- **Title search uses a case-insensitive regex.** Fine at this scale, but not index-backed; larger datasets would use a text index or Atlas Search.
- **Workflow constants are duplicated** in client and server (the server stays authoritative and re-validates).
- **Rate limits are in-memory per instance**; multiple instances would need a shared store (e.g. Redis).
- Render's free tier sleeps when idle, so the first request after a while can take ~30–50 s.
