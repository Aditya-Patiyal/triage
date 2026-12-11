# Triage: Incident Tracker for Small Dev Teams

> When production breaks, small teams coordinate in scattered chat threads and lose the history:
> who owned it, what was tried, when it was fixed and how long it took. **Triage** gives every
> incident a single record with a status workflow, a timeline of updates and a required postmortem.

**Live demo:** _coming soon_ · **API:** _coming soon_

---

## 1. Features
_To be completed (Phase 8)._

## 2. Technologies Used
| Layer | Tech |
|---|---|
| Frontend | React, Vite, React Router, Axios |
| Backend | Node.js, Express |
| Database | MongoDB (Atlas) with Mongoose |
| Auth | JWT, bcrypt |
| Validation | Zod |
| Testing | Jest, Supertest, mongodb-memory-server, Vitest, React Testing Library |
| AI tooling | Code0 VS Code extension |

## 3. Architecture
_To be completed: diagram + folder structure._

```
.
├── client/   # React SPA (Vite)
└── server/   # Express REST API
    ├── src/
    │   ├── config/        # env + DB connection
    │   ├── models/        # Mongoose schemas
    │   ├── routes/        # Express routers
    │   ├── controllers/   # request handlers
    │   ├── middleware/    # auth, validation, error handling
    │   ├── validators/    # Zod schemas
    │   └── utils/         # helpers
    └── tests/             # Jest + Supertest
```

## 4. Setup & Installation
**Prerequisites:** Node.js 20+, a MongoDB Atlas cluster (or local MongoDB).

```bash
git clone <repo-url>
cd triage

# Backend
cd server
cp .env.example .env      # then fill in MONGODB_URI and JWT_SECRET
npm install

# Frontend
cd ../client
cp .env.example .env
npm install
```

## 5. Running the Application
```bash
# terminal 1
cd server && npm run dev      # API on http://localhost:5050

# terminal 2
cd client && npm run dev      # App on http://localhost:5173
```

**Tests**
```bash
cd server && npm test
cd client && npm test
```

## 6. API Reference
_To be completed._

## 7. Screenshots / Demo
_To be completed._

## 8. AI Development Experience (Code0)
_To be completed from [CODE0_LOG.md](./CODE0_LOG.md)._

## 9. Specific Tasks Where Code0 Was Used
_To be completed (3–5 tasks)._

## Testing & Known Limitations
_To be completed._
