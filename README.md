# SmartLib — Smart Library Management System

SmartLib is a full-stack university library management platform built with **React + Vite + Tailwind CSS** on the frontend and **Node.js + Express + MongoDB** on the backend. It unifies study seat reservations, priority-aware seat queues during exam periods, book/equipment resource catalogs, and role-based portals for students, faculty, and library administrators.

---

## Architecture Overview

- **Frontend (`FE/`):** React 18 SPA powered by Vite 5, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v6, Axios (`src/api/client.js`), Lucide React icons, Sonner toasts, and `react-error-boundary`.
- **Backend (`CE2/`):** Express REST API with Mongoose ODM, HMAC-SHA256 JWT authentication (`utils/authTokens.js`), role-based middleware (`authenticate`, `requireRole`), and explicit CORS allowlisting (`utils/corsConfig.js`).
- **Legacy (`CE1/`):** Initial vanilla HTML/CSS/JS + backend evaluation build.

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
├── CE1/                 # First evaluation project (vanilla HTML/CSS/JS + backend)
├── CE2/                 # Express + Mongoose backend (MVC)
│   ├── config/          # MongoDB connection & status helpers
│   ├── controllers/     # Auth, Exam, User, Resource, Reservation, Seat controllers
│   ├── middleware/      # JWT authenticate, requireRole, centralized errorHandler
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express route definitions
│   ├── utils/           # authTokens, corsConfig, academicYears, regex
│   └── server.js        # Express app entry & CORS setup
├── FE/                  # React + Vite + Tailwind CSS v4 frontend
│   ├── src/
│   │   ├── api/         # Axios client.js & domain API modules
│   │   ├── app/         # App.jsx, providers.jsx (ErrorBoundary + Router + Auth + Toast), routes.jsx
│   │   ├── components/
│   │   │   ├── ui/      # Button, Input, Select, Card, Modal, Badge, Table, Spinner
│   │   │   ├── feedback/# ErrorState, EmptyState, LoadingState, Toast
│   │   │   ├── layout/  # Navbar, Sidebar, PageHeader, PageContainer, DashboardLayout
│   │   │   └── common/  # ProtectedRoute, ComingSoon, and shared feature helpers
│   │   ├── constants/   # library.js (shared academic departments and years)
│   │   ├── context/     # AuthContext.jsx
│   │   ├── features/    # Feature modules (admin-portal, faculty-portal, seats, resources, reservations)
│   │   ├── hooks/       # useAuth.js
│   │   ├── pages/       # public/, student/, admin/, faculty/, seats/, resources/, reservations/, NotFoundPage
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

---

## Resource Management Overview

The SmartLib Resources & Reservations module provides catalog discovery, department and category filtering, resource detail inspection, concurrency-safe reservations, active reservation tracking, return and cancellation workflows, and role-protected administrator inventory CRUD.

- **Catalog & Details (`/resources`, `/resources/:id`):** Authenticated users can browse books and equipment via `ResourcesCatalog.jsx`, inspect live `availableQuantity` and `totalQuantity`, and view individual resource details in `ResourceDetails.jsx` fetched via `GET /api/resources/:id`.
- **Reservations (`/reservations`):** Students and faculty can reserve eligible resources via `ReserveModal.jsx`, filter across `Active`, `Returned`, `Cancelled`, and `All` tabs (`ReservationTabs.jsx`), return active items, cancel active holds, and remove completed history records (`ReservationsPage.jsx`, `ReservationsList.jsx`, `ReservationCard.jsx`). Administrators see all user reservations under backend access control.
- **Administrator Inventory (`/manage-resources`):** Restricted to `library_admin` and `admin` roles via `ProtectedRoute` in `frontend/src/app/routes.jsx` (`manageResourcesRoutes.jsx`) and backend `authenticate` + `requireRole('library_admin', 'admin')` middleware (`ResourceManager.jsx`).

### Book and Equipment Categories

Every library resource belongs to one of two schema-enforced categories (`backend/models/Resource.js`):

- **Book:** Academic textbooks and reference material across departments (e.g., `CSE`, `AI & ML`, `ECE`).
- **Equipment:** Shared laboratory hardware and devices (e.g., calculators, laptops, GPU workstations, Arduino kits).

### Resource Search and Filtering

The catalog (`ResourcesCatalog.jsx`, `ResourceFilters.jsx`, `ResourceSearch.jsx`) supports combining:

- **Type filter:** `All`, `Book`, or `Equipment` (`type` query param).
- **Department filter:** Dynamic department list merged from default and catalog departments (`department` query param).
- **Debounced search:** Searches by resource name, department, type, or `customId` (`search` query param) using a `220ms` debounce and request-counter guard to prevent stale responses from overwriting newer filters.
- **Clear Filters:** Resets search, type, and department filters together.

### Resource Discovery Flow

```mermaid
flowchart TD
    A["User opens /resources or updates filters"] --> B["Debounce (220ms) in ResourcesCatalog"]
    B --> C["resourcesApi.getResources(type, department, search)"]
    C --> D["Axios client GET /api/resources"]
    D --> E["Express resourceRoutes -> resourceController.getResources"]
    E --> F["MongoDB Resource.find(filter) with escaped regex"]
    F --> G{"Results or Error?"}
    G -- "API / Network Error" --> H["ErrorMessage with Retry button"]
    G -- "Empty list" --> I["EmptyState with Clear Filters"]
    G -- "Items returned" --> J["Render ResourceCard grid + availability"]
    J --> K["Open /resources/:id -> ResourceDetails (GET /api/resources/:id)"]
```

---

## Resource Reservation & Return Workflows

Reservations are initiated from `ResourceCard` or `ResourceDetails` through `ReserveModal.jsx`. The frontend constructs the request from `AuthContext`, while `backend/controllers/reservationController.js` independently derives `userId`, `userName`, `userEmail`, `department`, `year`, and `userRole` from `req.user` populated by JWT `authenticate` middleware.

### Reservation Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant R as React (ReserveModal)
    participant A as reservationsApi (Axios client)
    participant E as Express (/api/reservations)
    participant M as Auth Middleware
    participant C as reservationController
    participant DB as MongoDB

    U->>R: Click Reserve and Confirm
    R->>A: createReservation(payload)
    A->>E: POST /api/reservations (Bearer JWT)
    E->>M: authenticate(req)
    M->>DB: Verify User from JWT id
    M-->>E: Attach req.user
    E->>C: Validate student/faculty role, string resourceId, no duplicate active hold, active count < 2
    C->>DB: Save tentative Reservation & atomic Resource.findOneAndUpdate (availableQuantity > 0, $inc -1)
    alt Allocation succeeds
        DB-->>C: Updated Resource
        C-->>E: 201 Created
        E-->>A: JSON success + reservation
        A-->>R: Resolve confirmation
        R-->>U: Close modal, show success banner, refresh catalog & reservations
    else Conflict / Limit / Out of stock
        DB-->>C: Limit exceeded or availableQuantity == 0 (delete tentative reservation)
        C-->>E: 400 / 409 error
        E-->>A: ApiError
        A-->>R: Reject with backend message
        R-->>U: Keep modal open and display backend reason
    end
```

### Reservation Rules & Limitations

Enforced authoritatively on the backend (`backend/controllers/reservationController.js`):

1. **Maximum Two Active Reservations:** A user may hold at most `2` active resource reservations simultaneously; a third attempt returns HTTP `400` (`Maximum 2 active resource reservations allowed.`).
2. **Duplicate Active Resource Prevention:** A user cannot create a second active reservation for a resource they already hold; duplicates return HTTP `409` (`You already have this resource reserved.`).
3. **Role Eligibility:** Only `student` and `faculty` accounts may create resource reservations (`403` for other roles).
4. **Concurrency-Safe Inventory Claim:** Inventory is decremented atomically with `{ _id: resource._id, availableQuantity: { $gt: 0 } }` and `$inc: { availableQuantity: -1 }`. If the last copy is claimed concurrently, the tentative reservation is deleted and HTTP `409` is returned.
5. **Network Failure Reconciliation:** On an ambiguous network failure (`status === 0`), `ReserveModal` prompts the user to verify current active reservations via `GET /api/reservations?status=active` before allowing a retry.

### Return & Cancellation Workflow

Active reservations can be returned (`POST /api/reservations/:id/return`) or cancelled (`PATCH /api/reservations/:id` with `{ status: 'cancelled' }`) from `/reservations` after confirmation in `ConfirmActionModal.jsx`. Completed (`returned` or `cancelled`) records can be removed via `DELETE /api/reservations/:id`.

```mermaid
flowchart TD
    A["User clicks Return Resource or Cancel on ReservationCard"] --> B["ConfirmActionModal prompts for confirmation"]
    B -- "Dismissed" --> C["Close dialog with no API call"]
    B -- "Confirmed" --> D["POST /api/reservations/:id/return or PATCH /api/reservations/:id"]
    D --> E["Express authenticate + owner/admin check"]
    E --> F["Atomic Reservation.findOneAndUpdate (status: active -> returned/cancelled)"]
    F --> G["Atomic Resource.findOneAndUpdate (availableQuantity < totalQuantity, $inc +1)"]
    G -- "Success" --> H["Reload reservations & refresh resource availability"]
    H --> I["Display success banner with updated copy count"]
    G -- "Failure (409 / 404 / 500 / network)" --> J["Keep reservation status unchanged and display error"]
```

---

## Administrator Resource Management

Administrators (`library_admin` or `admin`) manage library inventory at `/manage-resources` (`ResourceManager.jsx`):

- **Create Resource:** Validates non-empty `name` and `department`, valid `type` (`Book` or `Equipment`), non-negative integer `totalQuantity` and `availableQuantity`, and `availableQuantity <= totalQuantity`.
- **Edit Resource:** Updates permitted fields via `PUT /api/resources/:id`. Backend rejects reducing `totalQuantity` below active reservation count (`409 Conflict`) and prevents `availableQuantity` from exceeding `totalQuantity - activeCount`.
- **Delete Resource:** Opens `ConfirmActionModal` before calling `DELETE /api/resources/:id`. Backend rejects deletion (`409 Conflict`) when active reservations exist, and the UI preserves the item until deletion succeeds.

---

## Resources & Reservations API Endpoints

### Resources (`/api/resources`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/resources` | Public | List resources with optional `type`, `department`, and `search` string filters |
| `GET` | `/api/resources/:id` | Public | Fetch a single resource by MongoDB `_id` or `customId` |
| `POST` | `/api/resources` | `library_admin`, `admin` | Create a new `Book` or `Equipment` resource |
| `PUT` | `/api/resources/:id` | `library_admin`, `admin` | Update resource details and inventory quantities |
| `PATCH` | `/api/resources/:id` | `library_admin`, `admin` | Partially update resource details and inventory quantities |
| `DELETE` | `/api/resources/:id` | `library_admin`, `admin` | Delete a resource (blocked with `409` if active reservations exist) |

### Reservations (`/api/reservations`)

All reservation endpoints require `authenticate` (valid Bearer JWT). Non-admin callers are restricted to their own records (`req.user._id`).

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/reservations` | Authenticated (owner or admin) | List reservations with optional `status`, `resourceId`, and (admin-only) `userId` |
| `GET` | `/api/reservations/:id` | Authenticated (owner or admin) | Fetch a single reservation by `_id` or `customId` |
| `POST` | `/api/reservations` | `student`, `faculty` | Create a reservation (max 2 active, no duplicate resource, atomic inventory claim) |
| `POST` | `/api/reservations/:id/return` | Authenticated (owner or admin) | Return an active reservation and restore inventory |
| `PUT` / `PATCH` | `/api/reservations/:id` | Authenticated (owner or admin) | Transition an active reservation to `returned` or `cancelled` and restore inventory |
| `DELETE` | `/api/reservations/:id` | Authenticated (owner or admin) | Delete a `returned` or `cancelled` reservation record (`409` if still active) |

---

## Admin Portal, Faculty Portal & Study Seats

- **Admin Portal (`/admin`):** Restricted to `library_admin` and `admin` roles (`AdminDashboardPage.jsx`, `StudentDirectory.jsx`, `AddStudentModal.jsx`). Supports debounced student search, department filtering, student account creation (`POST /api/users/students`), and active-reservation-guarded student deletion (`DELETE /api/users/:id`).
- **Faculty Portal (`/faculty`):** Accessible to `faculty`, `library_admin`, and `admin` roles (`FacultyDashboardPage.jsx`, `FacultyPortalPage.jsx`, `AddExamModal.jsx`, `ExamList.jsx`). Supports department/year/keyword exam filtering, date-range and academic-year validation, and creator/department-scoped deletion.
- **Study Seats & Priority Queue (`/seats`):** Accessible to all authenticated roles (`SeatsPage.jsx`, `SeatMapPage.jsx`, `SeatGrid.jsx`, `SeatLegend.jsx`, `PriorityQueuePanel.jsx`). Supports zone/grid occupancy visualization, student seat booking (`PUT /api/seats/:seatCode/occupy`), exam-priority queue joining (`POST /api/seats/:seatCode/queue`), and atomic release/auto-allocation (`PUT /api/seats/:seatCode/release`). Queue priority equals `+100` for active or upcoming department examinations plus `academicYearRank * 10`, breaking ties by arrival time.

### Users, Exams & Seats API Endpoints

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/users/students` | `library_admin`, `admin` | List/filter student accounts by `department` and `search` |
| `POST` | `/api/users/students` | `library_admin`, `admin` | Create a student account |
| `DELETE` | `/api/users/:id` | `library_admin`, `admin` | Delete a non-admin student account without active reservations |
| `GET` | `/api/exams` | Public | List exams with optional `department`, `year`, and `search` filters |
| `GET` | `/api/exams/department/:dept` | Public | List exams for a department (and optional `year`) |
| `POST` | `/api/exams` | `faculty`, `library_admin`, `admin` | Schedule an exam (faculty scoped to own department) |
| `DELETE` | `/api/exams/:id` | `faculty`, `library_admin`, `admin` | Delete an exam (faculty scoped to own created exams) |
| `GET` | `/api/seats` | Authenticated | List seats (and waiting queues) with optional `department` filter |
| `PUT` | `/api/seats/:seatCode/occupy` | `student` | Book an available seat in the student's department |
| `PUT` | `/api/seats/:seatCode/release` | Occupant or `library_admin`/`admin` | Release seat and auto-allocate to highest-priority eligible waiter |
| `POST` | `/api/seats/:seatCode/queue` | `student` | Join occupied seat waiting queue with server-computed priority |
| `DELETE` | `/api/seats/:seatCode/queue/:studentId` | Self or `library_admin`/`admin` | Leave a seat waiting queue |

---

## Testing

See [`tests/README.md`](./tests/README.md) for the complete test structure. Quick commands:

```bash
# Backend unit & security test suites (93 tests)
cd backend && npm test

# Resources & Reservations route security suite (11 tests)
cd backend && node --test test/anviResourcesReservationsSecurity.test.js

# Frontend API client & module tests (4 tests)
cd frontend && node --test tests/apiClientAndModules.test.mjs

# Root-level frontend, backend, integration & E2E suites (28 tests)
npm run test:root

# Run all configured suites together
npm run test:all

# Frontend production build check
cd frontend && npm run build
```
