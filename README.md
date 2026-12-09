# SmartLib — Smart Library Management System

SmartLib is a full-stack university library management platform built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + MongoDB** on the backend. It unifies study seat reservations, priority-aware seat queues during exam periods, book/equipment resource catalogs, and role-based portals for students, faculty, and library administrators.

---

## Architecture Overview

- **Frontend (`frontend/`):** React 18 SPA powered by Vite 5, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v6, Axios (`src/api/client.js`), Lucide React icons, Sonner toasts, and `react-error-boundary`.
- **Backend (`backend/`):** Express REST API with Mongoose ODM, HMAC-SHA256 JWT authentication (`utils/authTokens.js`), role-based middleware (`authenticate`, `requireRole`), and explicit CORS allowlisting (`utils/corsConfig.js`).

### Authentication Flowchart

```
React UI (LoginPage / SignupPage)
   │
   ▼
Axios API Client (src/api/client.js)
   │  - Sends JSON to VITE_API_BASE_URL
   │  - Attaches Authorization: Bearer <sessionStorage("smartlibToken")>
   ▼
Express Server (backend/server.js)
   │  - CORS allowlist check (localhost:5173 / FRONTEND_URL)
   │  - Route middleware (authenticate / requireRole)
   ▼
MongoDB (User / Exam / Resource / Reservation / Seat models)
   │
   ▼
JWT Response ({ success, token, user })
   │
   ▼
React AuthContext (src/context/AuthContext.jsx)
   - Stores token in sessionStorage("smartlibToken")
   - Restores & validates session on startup via GET /api/auth/me
   - Clears session on 401 or logout
```

---

## Folder Structure

```text
SmartLib/
├── backend/
│   ├── config/          # MongoDB connection & status helpers
│   ├── controllers/     # Auth, Exam, User, Resource, Reservation, Seat controllers
│   ├── middleware/      # JWT authenticate, requireRole, centralized errorHandler
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express route definitions
│   ├── utils/           # authTokens, corsConfig, academicYears, regex
│   └── server.js        # Express app entry & CORS setup
├── frontend/
│   ├── src/
│   │   ├── api/         # Axios client.js & domain API modules
│   │   ├── app/         # App.jsx, providers.jsx (ErrorBoundary + Router + Auth + Toast), routes.jsx
│   │   ├── components/
│   │   │   ├── ui/      # Button, Input, Select, Card, Modal, Badge, Table, Tabs, Spinner, Skeleton
│   │   │   ├── feedback/# ErrorState, EmptyState, LoadingState, Toast
│   │   │   ├── layout/  # Navbar, Sidebar, PageHeader, PageContainer, DashboardLayout
│   │   │   └── common/  # ProtectedRoute, ComingSoon, and legacy compatibility wrappers
│   │   ├── context/     # AuthContext.jsx
│   │   ├── features/    # Feature modules (resources, reservations, seats, admin-portal, faculty-portal)
│   │   ├── hooks/       # useAuth.js, useApi.js
│   │   ├── pages/       # public/ (Landing, Login, Signup), student/ (StudentDashboard), NotFoundPage
│   │   ├── styles/      # index.css (Tailwind v4), theme.css (CSS design tokens)
│   │   └── utils/       # constants.js, errorHandler.js, formatters.js
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
└── tests/               # Organized backend, frontend, integration, and E2E test suites
```

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `MONGO_URI` / `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/smartlib` |
| `JWT_SECRET` | Secret key for signing JWTs | `<32+-char-random-secret>` |
| `FRONTEND_URL` | Explicit production frontend origin for CORS | `https://your-frontend.example.com` |
| `CLIENT_ORIGIN` | Optional comma-separated allowed origins | `http://localhost:5173` |
| `ADMIN_SECRET` | Backend-only admin setup secret | `<admin-secret>` |

### Frontend (`frontend/.env`)

| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:5000/api` |
| `VITE_APP_NAME` | Application display name | `SmartLib` |

> **Security:** Never place `MONGO_URI`, `JWT_SECRET`, `ADMIN_SECRET`, `ADMIN_KEY`, `INITIAL_ADMIN_EMAIL`, or `INITIAL_ADMIN_PASSWORD` in `frontend/.env` or any `VITE_*` variable.

---

## Getting Started

### 1. Backend

```bash
cd backend
npm install
npm start
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

The React app runs at `http://localhost:5173` and connects to `http://localhost:5000/api`.

---

## Security, CORS & Error Handling

- **JWT Storage:** Tokens are stored in `sessionStorage` under `"smartlibToken"` (never `localStorage`) and attached automatically by the Axios request interceptor.
- **Session Restoration:** On startup, `AuthContext` calls `GET /api/auth/me` whenever a token exists in `sessionStorage`, clearing invalid/expired tokens automatically.
- **CORS:** `backend/server.js` uses `resolveCorsOptions` with `FRONTEND_URL` / `CLIENT_ORIGIN`, allows `http://localhost:5173` in development, handles `OPTIONS` preflight requests, and rejects wildcard origins in production.
- **Graceful Degradation:** `AppProviders` wraps the app in `react-error-boundary`, `src/utils/errorHandler.js` normalizes all Axios/HTTP/network/timeout errors without leaking stack traces, and `StudentDashboardPage` loads `/api/health`, `/api/auth/me`, and `/api/exams/department/:dept` independently so one failed call never blanks the page.

---

## Deployment

- **Frontend:** Build static assets with `cd frontend && npm run build` (`dist/`), setting `VITE_API_BASE_URL=https://smartlib-sjya.onrender.com/api`.
- **Backend:** Set `NODE_ENV=production`, `FRONTEND_URL=<deployed-frontend-url>`, `MONGO_URI`, and `JWT_SECRET`, then run `npm start` inside `backend/`.
