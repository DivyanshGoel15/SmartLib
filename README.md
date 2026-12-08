# SmartLib — Library Seat Reservation System

SmartLib is a web-based library management application focused on seat reservations and library resource management. It combines a browser-based interface with a Node.js/Express backend and MongoDB storage.

The backend is organized into routes, controllers, models, middleware, configuration, and utility modules. It is designed to validate requests, enforce access rules for protected actions, and preserve reservation and resource consistency.

> **Repository:** https://github.com/DivyanshGoel15/SmartLib

## Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Backend Overview](#backend-overview)
- [API Overview](#api-overview)
- [Security and Data Integrity](#security-and-data-integrity)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Development Workflow](#development-workflow)

## Features

- **Seat reservations:** View seat information and perform supported seat reservation actions.
- **Resource management:** Manage library resources such as books and equipment.
- **Resource availability:** Track total and available quantities.
- **Waiting queue:** Support queue-based handling for users waiting for a seat or resource, where enabled by the relevant workflow.
- **Authentication and authorization:** Protect operations that require a signed-in user or particular permissions.
- **Reservation ownership checks:** Prevent users from modifying another user's reservation or queue entry where those checks are implemented.
- **Input validation:** Validate request data and resource quantities on the backend.
- **Conflict handling:** Return appropriate errors when an operation conflicts with the current reservation or inventory state.
- **Automated tests:** Test backend behavior, security rules, and API integration.

## Technology Stack

| Technology | Role |
|---|---|
| React 18, Vite, React Router | Modern single-page frontend application (`frontend/`) |
| HTML, CSS, JavaScript | Legacy static portal pages (`backend/public/` & root portals) |
| Node.js | JavaScript runtime for the backend |
| Express.js | HTTP server, routing, and middleware |
| MongoDB | Document database |
| Mongoose | MongoDB models, schema validation, and queries |
| `node --test` | Automated unit, integration, security, and E2E tests |
| Git and GitHub | Version control and collaboration |

Authentication-related packages and mechanisms should be confirmed against the current `package.json` and source files before changing or documenting them.

## Architecture

SmartLib follows a modular client-server design:

```text
Browser UI
   |
   | HTTP requests / JSON responses
   v
Express routes
   |
   v
Middleware
(authentication, authorization, request processing)
   |
   v
Controllers
(request handling and application rules)
   |
   v
Mongoose models
   |
   v
MongoDB
```

- **Routes** connect HTTP methods and URL paths to request handlers.
- **Middleware** performs cross-cutting tasks such as authentication and request processing.
- **Controllers** validate and process requests, call models, and return HTTP responses.
- **Models** define data structures and database operations.
- **Utilities** hold reusable helpers such as validation and identifier handling.

## Project Structure

The following is a guide to the backend modules discussed in this project. Check the current branch for the exact full directory tree.

```text
SmartLib/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── reservationController.js
│   │   └── resourceController.js
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── Resource.js
│   │   └── Reservation.js
│   ├── routes/
│   │   └── seatRoutes.js
│   ├── utils/
│   │   ├── academicYears.js
│   │   ├── authTokens.js
│   │   ├── corsConfig.js
│   │   └── regex.js
│   ├── tests/
│   └── server.js
├── js/
├── css/
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

Some folders or filenames may differ in the current checkout; use the repository itself as the source of truth.

## Getting Started

### Prerequisites

Install:

- [Node.js](https://nodejs.org/) and npm
- A MongoDB database, such as a MongoDB Atlas cluster or local MongoDB
- [Git](https://git-scm.com/)

### 1. Clone the repository

```bash
git clone https://github.com/DivyanshGoel15/SmartLib.git
cd SmartLib
```

### 2. Install dependencies

Install dependencies from the repository root if it contains the relevant `package.json`:

```bash
npm install
```

If the backend has its own `package.json`, install its dependencies as well:

```bash
cd backend
npm install
```

Run installation only in directories that actually contain a `package.json`.

## Environment Configuration

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and configure:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=replace_with_a_strong_32_byte_secret
ADMIN_SECRET=replace_with_admin_secret
FACULTY_REGISTRATION_SECRET=replace_with_faculty_onboarding_secret
TEST_MONGODB_URI=mongodb://127.0.0.1:27017/smartlib_test
```

### Frontend (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_APP_NAME=SmartLib
```

### Important security notes

- Do not commit `.env` files or real credentials to GitHub.
- Use strong, unique secrets outside development.
- Add `.env` to `.gitignore`.
- For MongoDB Atlas, ensure the database user credentials and Network Access allowlist are configured correctly.
- Use a separate test database for automated tests; do not run destructive tests against production data.

## Running the Application

### Start Backend & React Frontend

1. **Backend API (`http://localhost:5000`)**:
   ```bash
   cd backend
   npm install
   npm start
   ```
2. **React + Vite Frontend (`http://localhost:5173`)**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. **Production Frontend Build**:
   ```bash
   cd frontend
   npm run build
   ```

### Authentication & API Communication Flow

- `frontend/src/api/client.js` reads `VITE_API_BASE_URL`, attaches `Authorization: Bearer <token>` from `sessionStorage.getItem('smartlibToken')`, normalizes backend errors into `ApiError`, and triggers `smartlib:unauthorized` on HTTP `401`.
- `frontend/src/context/AuthContext.jsx` restores sessions via `GET /api/auth/me` and enforces role-based routing via `ProtectedRoute.jsx` (`student`, `faculty`, `library_admin`, `admin`).

## Backend Overview

### Resource model

The `Resource` model defines fields including:

- `customId` — optional human-readable resource identifier.
- `name` — resource name.
- `type` — restricted to `Book` or `Equipment`.
- `department` — associated department.
- `totalQuantity` — total number of units.
- `availableQuantity` — currently available units.

The schema validates required fields, non-negative whole-number quantities, and that available quantity does not exceed total quantity. It also enables `createdAt` and `updatedAt` timestamps and formats a convenient `id` field in serialized output.

### Resource controller

The resource controller supports resource listing, lookup, creation, updating, and deletion. It includes input validation and conflict checks against active reservations when changing inventory.

### Reservation and seat workflows

The reservation controller and seat routes coordinate seat-related operations and reservation behavior. Sensitive actions should validate the authenticated user's identity and permissions on the server, rather than trusting user IDs supplied by the browser.

## API Overview

SmartLib exposes backend HTTP endpoints through Express routes. Exact endpoint paths, payloads, and authentication requirements are defined by the current route files; consult those files before relying on a particular URL.

| API area | Typical purpose |
|---|---|
| Authentication | Sign-in or other authentication actions supported by the implementation |
| Resources | List, retrieve, create, update, and delete resources |
| Seats | Retrieve seat information and perform permitted seat operations |
| Reservations | Create, update, cancel, or release reservations where implemented |
| Health | Report service health if a health endpoint is configured |

### Common HTTP status codes

| Status | Meaning |
|---|---|
| `200 OK` | Request succeeded |
| `201 Created` | Resource created |
| `400 Bad Request` | Input is invalid |
| `401 Unauthorized` | Authentication is missing or invalid |
| `403 Forbidden` | The authenticated user lacks permission |
| `404 Not Found` | Requested resource does not exist |
| `409 Conflict` | Request conflicts with current data or reservation state |
| `500 Internal Server Error` | Unexpected server-side error |
| `503 Service Unavailable` | Service or required dependency is unavailable |

## Security and Data Integrity

The backend includes security-hardening work for authentication, authorization, request validation, and reservation integrity. Important principles include:

- Authenticate requests before allowing access to protected operations.
- Enforce authorization and reservation ownership on the server.
- Derive sensitive user identity and priority data from trusted authenticated account information where the workflow requires it.
- Validate incoming values and reject malformed or unsupported data.
- Escape user-supplied search text before using it in regular expressions.
- Validate resource quantities and prevent invalid inventory states.
- Use conditional database updates or appropriate transactional safeguards when concurrent operations could conflict.
- Keep database credentials and signing secrets out of source control.
- Handle database disconnection and errors without assuming that the database is available.

No single schema validator or middleware function guarantees that all reservation race conditions are prevented. Concurrency safety must be verified across the complete reservation workflow.

## Testing

Run the test command configured in `package.json`, commonly:

```bash
npm test
```

Run it from the directory that defines the test script. If the repository separates backend tests from root scripts, follow the backend's test configuration.

Tests discussed during development cover areas such as:

- Authentication and authorization
- Seat and reservation API behavior
- Reservation ownership checks
- Input validation
- Inventory and conflict handling
- API integration and error handling

**Previously reported local results:** 93/93 tests passed, including 7/7 integration tests, after security-hardening changes. These are historical results, not a guarantee that the current `main` branch or current environment has the same result. Re-run the tests before using these numbers as a current status claim.

## Troubleshooting

### MongoDB is disconnected

1. Check that the application loaded the intended environment variables.
2. Verify the MongoDB connection string and database credentials.
3. For MongoDB Atlas, confirm the current public IP is permitted in Network Access.
4. Check network access and the server logs.
5. Confirm the configured test database is separate from production.

### Port is already in use

Another process may already be using the configured port. Stop the previous development server or configure a different available port.

### API returns `401` or `403`

Check that the request includes valid authentication credentials and that the signed-in user has permission to perform the operation.

### API returns `409`

The request may conflict with an existing reservation or inventory state. Refresh the relevant data and retry only if the operation is still valid.

## Development Workflow

1. Pull the latest changes from the intended branch.
2. Create a feature branch for your work.
3. Install dependencies using the project's lock file.
4. Configure local environment variables.
5. Run the application and relevant tests.
6. Review changes before committing.
7. Commit only the intended files and open a pull request or merge according to the team's workflow.

Useful Git commands:

```bash
git status
git log -1 --oneline
git diff
npm test
```

---

## Resource Management Overview

The SmartLib Resources & Reservations module provides catalog discovery, department and category filtering, resource detail inspection, concurrency-safe reservations, active reservation tracking, return/cancellation workflows, and role-protected administrator inventory CRUD.

- **Catalog & Details (`/resources`, `/resources/:id`)**: Authenticated users can browse all books and equipment, inspect live `availableQuantity` and `totalQuantity`, and open a resource's detail page fetched via `GET /api/resources/:id`.
- **Reservations (`/reservations`)**: Students and faculty can reserve eligible resources, view Active / Returned / Cancelled / All tabs, return active items, cancel active holds, and remove completed history records. Administrators see all user reservations under backend access control.
- **Administrator Inventory (`/manage-resources`)**: Restricted to `library_admin` and `admin` roles via `ProtectedRoute` and backend `authenticate` + `requireRole('library_admin', 'admin')` middleware.

## Book and Equipment Categories

Every library resource belongs to one of two schema-enforced categories (`backend/models/Resource.js`):

- **Book**: Academic textbooks and reference material across departments (e.g., `CSE`, `AI & ML`, `ECE`).
- **Equipment**: Shared laboratory hardware and devices (e.g., calculators, laptops, GPU workstations, Arduino kits).

## Resource Search and Filtering

The catalog (`ResourcesCatalog.jsx`, `ResourceFilters.jsx`, `ResourceSearch.jsx`) supports combining:

- **Type filter**: `All`, `Book`, or `Equipment` (`type` query param).
- **Department filter**: Dynamic department list populated from catalog records (`department` query param).
- **Debounced search**: Searches by resource name, department, type, or `customId` (`search` query param) using a 220ms debounce and request counter to avoid stale UI overwrites.
- **Clear Filters**: Resets search, type, and department together.

### Resource Discovery Flow

```mermaid
flowchart TD
    A["User opens /resources or changes search/filters"] --> B["Debounce (220ms) in ResourcesCatalog"]
    B --> C["resourcesApi.getResources(type, department, search)"]
    C --> D["Express GET /api/resources"]
    D --> E["MongoDB Resource.find(filter) with escaped regex"]
    E --> F{"Results or Error?"}
    F -- "Error / Network failure" --> G["ErrorMessage with Retry button"]
    F -- "Empty list" --> H["EmptyState with Clear Filters"]
    F -- "Items returned" --> I["Render ResourceCard grid + live availability"]
    I --> J["Click View Details -> GET /api/resources/:id"]
```

## Resource Reservation Workflow

Reservations are initiated from `ResourceCard` or `ResourceDetails` via `ReserveModal.jsx`. The frontend constructs the request using the authenticated user from `AuthContext`, while the backend (`backend/controllers/reservationController.js`) independently derives `userId`, `userName`, `userEmail`, `department`, `year`, and `userRole` from `req.user` populated by JWT authentication middleware.

```mermaid
sequenceDiagram
    participant U as User
    participant R as React (ReserveModal)
    participant A as API Client (reservationsApi)
    participant E as Express Router (/api/reservations)
    participant M as Auth Middleware
    participant C as Reservation Validation
    participant DB as MongoDB

    U->>R: Click Reserve & Confirm
    R->>A: createReservation(payload)
    A->>E: POST /api/reservations (Bearer JWT)
    E->>M: authenticate(req)
    M->>DB: Verify User by decoded JWT id
    M-->>E: Attach req.user
    E->>C: Check role (student/faculty), duplicate active reservation, active count < 2
    C->>DB: Save tentative Reservation & atomic Resource.findOneAndUpdate (availableQuantity > 0, $inc -1)
    alt Allocation succeeds
        DB-->>C: Updated Resource
        C-->>E: 201 Created
        E-->>A: JSON success + reservation
        A-->>R: Resolve result
        R-->>U: Close modal, show success banner, refresh catalog & reservations
    else Conflict / Limit / Out of stock
        DB-->>C: Limit exceeded or availableQuantity == 0 (delete tentative reservation)
        C-->>E: 400 / 409 error message
        E-->>A: ApiError
        A-->>R: Reject with backend reason
        R-->>U: Keep modal open and display specific error
    end
```

## Reservation Limitations

The backend (`backend/controllers/reservationController.js`) enforces the following authoritative limits:

1. **Maximum Two Active Reservations**: A user may hold at most `2` active resource reservations at the same time. Attempting a third returns HTTP `400` (`Maximum 2 active resource reservations allowed.`).
2. **Duplicate Active Resource Prevention**: A user cannot create a second active reservation for a resource they already have actively reserved. Attempting to do so returns HTTP `409` (`You already have this resource reserved.`).
3. **Role Eligibility**: Only `student` and `faculty` accounts may create resource reservations (`403` for other roles).
4. **Concurrency-Safe Inventory Claim**: Availability is decremented atomically with `{ _id: resource._id, availableQuantity: { $gt: 0 } }` and `$inc: { availableQuantity: -1 }`; if the last copy is claimed concurrently, the tentative reservation is deleted and HTTP `409` is returned.
5. **Network Failure Reconciliation**: On an ambiguous network failure (`status === 0`), `ReserveModal` requires verifying reservation state against `GET /api/reservations?status=active` before allowing another submission.

## Return Resource Workflow

Active reservations can be returned from `/reservations` (or cancelled via `PATCH /api/reservations/:id`).

```mermaid
flowchart TD
    A["User clicks Return Resource on ReservationCard"] --> B["ConfirmActionModal asks for confirmation"]
    B -- "Cancelled" --> C["Close dialog, no API call"]
    B -- "Confirmed" --> D["reservationsApi.returnReservation(id) -> POST /api/reservations/:id/return"]
    D --> E["Express authenticate + ownership/admin check"]
    E --> F["Atomic Reservation.findOneAndUpdate (status: active -> returned, set returnedAt)"]
    F --> G["Atomic Resource.findOneAndUpdate (availableQuantity < totalQuantity, $inc +1)"]
    G -- "Success" --> H["Reload reservations & refresh resource availability"]
    H --> I["Show success banner with updated availability"]
    G -- "Failure (409 / 404 / 500 / network)" --> J["Keep reservation status unchanged and display error"]
```

## Administrator Resource Management

Administrators (`library_admin` or `admin`) manage library inventory at `/manage-resources` (`ResourceManager.jsx`):

- **Create Resource**: Validates required `name` and `department`, valid `type` (`Book` | `Equipment`), non-negative integer `totalQuantity` and `availableQuantity`, and `availableQuantity <= totalQuantity`.
- **Edit Resource**: Updates permitted fields via `PUT /api/resources/:id`. Backend prevents reducing `totalQuantity` below active reservations (`409 Conflict`) and rejects inconsistent `availableQuantity` values.
- **Delete Resource**: Opens an accessible confirmation dialog before calling `DELETE /api/resources/:id`. Backend rejects deletion (`409 Conflict`) if the resource has active reservations, and the UI preserves the row until deletion succeeds.

## API Endpoints

### Resources (`/api/resources`)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/resources` | Public | List resources with optional `type`, `department`, `search` query params |
| `GET` | `/api/resources/:id` | Public | Fetch single resource by MongoDB `_id` or `customId` |
| `POST` | `/api/resources` | `library_admin`, `admin` | Create a new Book or Equipment resource |
| `PUT` | `/api/resources/:id` | `library_admin`, `admin` | Update resource fields and inventory quantities |
| `PATCH` | `/api/resources/:id` | `library_admin`, `admin` | Partially update resource fields and inventory quantities |
| `DELETE` | `/api/resources/:id` | `library_admin`, `admin` | Delete resource (blocked with `409` if active reservations exist) |

### Reservations (`/api/reservations`)

All reservation endpoints require `authenticate` (valid Bearer JWT). Non-admin users can only access and act on their own reservations.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/api/reservations` | Authenticated (owner or admin) | List reservations with optional `status`, `resourceId`, and (admin-only) `userId` |
| `GET` | `/api/reservations/:id` | Authenticated (owner or admin) | Fetch single reservation by `_id` or `customId` |
| `POST` | `/api/reservations` | `student`, `faculty` | Create a reservation (max 2 active, no duplicate resource, atomic inventory decrement) |
| `POST` | `/api/reservations/:id/return` | Authenticated (owner or admin) | Return an active reservation and restore inventory |
| `PUT` / `PATCH` | `/api/reservations/:id` | Authenticated (owner or admin) | Transition an active reservation to `returned` or `cancelled` and restore inventory |
| `DELETE` | `/api/reservations/:id` | Authenticated (owner or admin) | Delete a `returned` or `cancelled` reservation record (`409` if still active) |

