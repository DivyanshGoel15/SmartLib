# Contributing to SmartLib

Welcome to SmartLib! This guide describes our codebase organization, coding conventions, and Git workflow.

## Architecture & Folder Structure

```text
SmartLib/
├── backend/
│   ├── config/          # MongoDB connection (db.js)
│   ├── controllers/     # Request validation & business logic
│   ├── middleware/      # JWT authentication, role checks, centralized error handling
│   ├── models/          # Mongoose schemas (User, Resource, Reservation, Exam, Seat)
│   ├── routes/          # Express route definitions
│   ├── scripts/         # Admin seeding & password migration utilities
│   ├── test/            # Backend unit & security test suites
│   └── utils/           # JWT signing/verification, CORS config, academic years, regex escaping
├── frontend/
│   └── src/
│       ├── api/         # Centralized Axios client (client.js) and domain API modules
│       ├── app/         # App.jsx, providers.jsx, routes.jsx
│       ├── components/  # ui/, feedback/, layout/ (DashboardLayout, etc.), and common/ compatibility wrappers
│       ├── constants/   # Shared academic departments and years (library.js)
│       ├── context/     # AuthContext.jsx (sessionStorage smartlibToken + /api/auth/me)
│       ├── features/    # Feature modules (auth, student-portal, admin-portal, faculty-portal, seats, resources, reservations)
│       ├── hooks/       # useAuth.js, useApi.js
│       ├── pages/       # Route pages (public/, student/, resources/, reservations/, NotFoundPage)
│       ├── styles/      # index.css (Tailwind v4), theme.css (CSS design tokens)
│       └── utils/       # constants.js, errorHandler.js, formatters.js
└── tests/               # Root-level frontend, backend, integration, and e2e test suites
```

## Coding Conventions

1. **Centralized API Communication**:
   - All frontend HTTP requests must go through `frontend/src/api/client.js` (`get`, `post`, `put`, `patch`, `del`).
   - Pass query parameters via `{ params: { ... } }` rather than manually building `URLSearchParams` strings.
   - Never hardcode `x-admin-secret` or backend secrets in frontend files.
2. **Authentication & Authorization**:
   - Frontend reads `smartlibToken` from `sessionStorage` via `AuthContext.jsx` and `client.js`.
   - Backend routes enforce `authenticate` and `requireRole(...)` and always derive user identity/roles from `req.user`, never from `req.body` or `req.query`.
3. **Validation & Concurrency**:
   - Validate all string/integer/date inputs on the backend before querying MongoDB.
   - Use conditional atomic Mongoose updates (`findOneAndUpdate`) for inventory claims, returns, and seat queue handoffs.
4. **React Components & State**:
   - Keep feature workflows inside `frontend/src/features/<feature>/` and reuse shared UI/feedback/layout components from `frontend/src/components/ui/`, `frontend/src/components/feedback/`, `frontend/src/components/layout/`, and `frontend/src/components/common/`.
   - Handle initial loading, refresh loading, empty states, `401` expiry, and API/network errors with retry actions.
   - Do not put state variables inside `useCallback` dependencies if doing so triggers duplicate fetches after initial load; prefer refs for load tracking.

## Module Ownership

- **Auth, Shared Client, Layout, Student Portal**: Divyansh
- **Admin Portal, Faculty Portal, Study Seats & Priority Queue**: Divyanjali
- **Resource Catalog, Resource Details, Reservations & Admin Resource Management**: Anvi

## Git Workflow

1. Never commit or push directly to `main`.
2. Create a descriptive branch from the target base branch (e.g., `feat/<topic>` or `refactor/<topic>`).
3. Keep commits focused, never commit `.env` files, `node_modules`, or `frontend/dist/`.
4. Run backend tests, root tests, and `cd frontend && npm run build` before opening a pull request.
