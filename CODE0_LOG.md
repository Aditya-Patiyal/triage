# Code0 Usage Log

Working log, filled in **as each task happens**. The best 3–5 entries go into the README (sections 8 and 9).
Save screenshots to `docs/code0/` and link them here.

> Only record tasks you actually did with Code0. The reviewers say AI-generated code you can't
> validate or explain doesn't count, and they're likely to ask about these in a follow-up.

---

## Template

### [#] Task title

- **Date / phase:**
- **What I asked Code0:** (prompt, paraphrased or exact)
- **What it produced:**
- **What I verified independently:** (tests run, docs checked, edge cases tried, things I changed)
- **Outcome:** (kept as-is / modified / rejected, and why)
- **Screenshot:** `docs/code0/<file>.png`

---

## Ideas for genuine Code0 tasks on this codebase

Each one fits a category the brief names (understanding, components, APIs, DB integration, debugging, refactoring, testing):

1. **Understanding:** ask Code0 to explain how a request flows through `requireAuth → validate → controller → errorHandler`, and what Express 5 changes about async errors. Verify by throwing inside a controller and checking the JSON response.
2. **Testing:** ask Code0 for a new test, e.g. "an assignee who is later unassigned can no longer change status". Verify it fails when you break the rule in `isParticipant`.
3. **API / DB feature:** add a small feature with Code0, e.g. a `reporter=me` filter, or `GET /api/incidents/export.csv`. Verify with Supertest plus a manual check.
4. **Component work / refactor:** ask Code0 to review `IncidentDetailPage.jsx` and split it (e.g. extract an `IncidentMeta` component). Verify the UI tests and e2e still pass.
5. **Debugging:** the deploy (CORS between Vercel and Render, env vars, Atlas IP allow-list) usually produces a real bug. Use Code0 to diagnose it and log what it got right or wrong.

---

## Entries

<!-- Add entries below -->
