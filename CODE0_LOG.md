# Code0 Usage Log

The record of every task done with Code0 (CodeZero AI IDE v2.3.2 by Frigga Labs) on this project, written as each task happened on 12 Dec 2026. A summary is in README sections 8 and 9.

**Setup:** VS Code, CodeZero signed in on the free tier; AI provider Claude, model Opus 5.5, Code-Zero agent, **"asks first"** mode, so Code0 proposes a plan and changes nothing until it's approved.

**How the work was split:** the prompts were drafted with Claude Code, which also built most of the app. I typed them into Code0, approved its plans and took the screenshots. After each task, Claude Code checked Code0's changes separately (tests, lint, build, browser) before committing them. Times and token counts below are the ones Code0 showed.

---

### 1. Understand the status-change endpoint

- **Prompt:** "Explain how a PATCH /api/incidents/:id/status request flows through this server, from route to database. Why does it use findOneAndUpdate with the old status in the filter?"
- **What Code0 did:** searched the index for `status`, read about 10 files (routes, middleware, validators, controller, constants, `workflow.test.js`). 45 s, 4.8k tokens, 12 tool calls.
- **What it produced:**
  - The request path in 5 stages, with file:line links: app/routing → `requireAuth` → `validate` (Zod, including the postmortem `superRefine`) → `changeStatus` (lines 124–173) → `errorHandler`.
  - Why the old status is in the filter, with two race examples: two people clicking "Investigating" at once, and resolve versus monitoring. It named the pattern as optimistic concurrency (compare-and-swap) and pointed to the test at `workflow.test.js:113-123`.
  - **3 gaps:**
    - Only `status` is guarded, so an assignee change between the read and the write isn't caught.
    - The timeline insert happens outside a transaction.
    - `runValidators: true` adds little, because Zod already restricts the value.
- **Verified:** the file and line references match the code, and the concurrency test passes. Gap 2 was already in Known Limitations; gap 1 has been added there.
- **Outcome:** a useful explanation, plus one new known limitation.
- **Screenshot:** [`docs/code0/task1-understand.png`](docs/code0/task1-understand.png)

### 2. Test: reopening a resolved incident is recorded on the timeline

- **Prompt:** "Write a Jest + Supertest test in server/tests/workflow.test.js that checks a resolved incident can be reopened and that the reopen shows up in the timeline."
- **What Code0 did:**
  - Read 5 files and noticed that the existing reopen test (around line 97) checks the 200 response and the cleared `resolvedAt`, but never the timeline. It added to that file instead of replacing anything.
  - Had a "Test Writer" helper agent draft the case. It then checked the draft against the controller: Alice is the reporter, Bob is the assignee, and the timeline is returned oldest first.
  - Inserted the test after line 106 and ran `npm test -- tests/workflow.test.js`.
- **What it produced:** one test.
  - Alice resolves the incident with a postmortem, then Bob reopens it with a note.
  - It expects a 200 response and status `open`.
  - It expects the timeline to be `created, status_change, status_change`, with a last entry of `resolved → open` carrying Bob's note and Bob as author.
  - Because different people resolve and reopen, the test would catch a reopen credited to the wrong user. Code0 left out an allowed-transitions check, because `incidents.test.js:95` already covers it.
- **Verified:** workflow suite 20/20, lint clean, a 17-line diff in one file.
- **Outcome:** kept as written.
- **Screenshot:** [`docs/code0/task2-test.png`](docs/code0/task2-test.png)

### 3. Feature: "Reported by me" filter

- **Prompt:** "Add a 'Reported by me' filter: support reporter=me in the list incidents API (validator + controller) and add a checkbox for it in client/src/components/IncidentFilters.jsx."
- **What Code0 did:**
  - Searched for `reporter|listIncidents|IncidentFilters`, read the API client, and looked at the existing `assignee=me` code as a pattern to copy. 2 min 34 s, 4.8k tokens, 15 tool calls.
  - Made 4 edits:
    - validator: `z.literal('me', 'Reporter filter only supports "me"')`
    - controller: `filter.reporter = req.user._id`
    - a checkbox in `IncidentFilters.jsx`
    - `reporter: ''` in the `DEFAULTS` of `IncidentsPage.jsx`. This edit wasn't asked for, but it is needed: the page only reads the URL parameters listed there, and the entry also makes "Clear filters" reset the new checkbox. Code0 explained this.
  - Checked that Zod 4.6.7 accepts the custom message, ran the server tests (60/60) and built the client.
  - Said plainly that the new filter had no test and hadn't been tried in a browser, then asked: "Should I add the test and then commit?"
- **Follow-up prompt:** "Yes, add the test. Don't commit, I'll handle commits."
  - The Test Writer helper drafted the tests. Code0 confirmed that `POSTMORTEM` is exported and checked the route path, removed two duplicate checks from the draft, and added 3 tests:
    - each user sees only their own incidents, including a resolved one (Carol, who reported nothing, gets an empty list)
    - `reporter=me` combined with `assignee=me` returns only incidents matching both
    - `bob`, a user id and `ME` are rejected with the exact error message
  - Server tests went from 60 to 63, all passing.
- **Verified:**
  - Server 63/63, client 28/28, lint and build clean.
  - In a browser test with Playwright as Alice: ticking the box changes the URL to `?status=all&reporter=me` and the list goes from 10 rows to Alice's 3. Unticking removes the parameter. No console errors.
- **Outcome:** kept.
- **Screenshots:** [`docs/code0/task3-feature.png`](docs/code0/task3-feature.png), [`docs/code0/task3b-feature-test.png`](docs/code0/task3b-feature-test.png)

### 4. Refactor: extract `DeleteButton`

- **Prompt:** "Refactor client/src/pages/IncidentDetailPage.jsx: move the DeleteButton into its own component file and keep behaviour the same."
- **What Code0 did:**
  - Read the page and listed `components/` so the new file would follow the existing convention of named exports. 4.1k tokens, 6 tool calls.
  - Created `components/DeleteButton.jsx` with the code moved unchanged, and removed the `useState`, `getErrorMessage` and `Alert` imports that only the button used.
  - Ran lint, the tests (28/28) and the build.
  - Pointed out that no unit test covers `DeleteButton`, so passing tests alone don't prove its behaviour is unchanged.
- **Verified:** client 28/28, lint, build. The e2e smoke step "delete with inline confirmation" passes, along with the rest of the 17 checks, with no console errors. This covers the gap Code0 raised.
- **Outcome:** kept.
- **Screenshot:** [`docs/code0/task4-refactor.png`](docs/code0/task4-refactor.png)

---

### Takeaways

- Code0 searched and read the code before every change, and ran tests or the build afterwards without being asked.
- It reported its own gaps (no test, not tried in a browser, tests that can't prove behaviour is unchanged) instead of overclaiming.
- Its one unrequested change was necessary, and it explained it.
- Asked only to explain the code, it found a concurrency gap that hadn't been documented.
