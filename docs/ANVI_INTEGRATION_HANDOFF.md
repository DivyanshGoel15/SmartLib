# SmartLib — Anvi's Resources, Reservations & Resource Management Integration Notes

**Branch:** `feat/anvi-resources-reservations`  
**Base Branch:** `main` (`f8ed44d`)

## 1. Minimal Shared React Foundation (Handoff to Divyansh)

Because `frontend/` was not yet present in `main`, only the minimum shared Vite + React foundation was created so Anvi's features could run and build cleanly:

- `frontend/package.json` & `frontend/package-lock.json` (`react`, `react-dom`, `react-router-dom`, `vite`, `@vitejs/plugin-react`)
- `frontend/vite.config.js` (dev server on `http://localhost:5173`)
- `frontend/.env.example` (`VITE_API_BASE_URL=http://localhost:5000/api`)
- `frontend/index.html` & `frontend/src/main.jsx`
- `frontend/src/styles/theme.css`
- `frontend/src/api/client.js` (reads `import.meta.env.VITE_API_BASE_URL`, attaches `Authorization: Bearer <token>` from `sessionStorage.getItem("smartlibToken")`, parses JSON, surfaces backend `ApiError` messages)
- `frontend/src/context/AuthContext.jsx` (reads `smartlibToken` from `sessionStorage`, verifies session via `GET /api/auth/me`, exposes `user`, `role`, `isAuthenticated`, `isAdmin`, `setSession`, `logout`, `refreshUser`)
- `frontend/src/components/Layout/` & `frontend/src/components/common/` (`Layout`, `LoadingState`, `EmptyState`, `StatusBanner`, `PlaceholderPage`)
- `frontend/src/App.jsx` (mounts `AuthProvider`, `BrowserRouter`, `Layout`, Anvi's routes, and placeholders for `/`, `/login`, `/signup`, `/admin`, `/faculty`, `/seats`)

### Remaining Work for Divyansh
- Implement `frontend/src/api/authApi.js` and `frontend/src/features/auth/` (`/login`, `/signup`), calling `useAuth().setSession({ token, user })` after backend login/register succeeds.
- Implement the landing page (`/`) and `frontend/src/features/student-portal/`.
- Add any route-guard wrappers (`ProtectedRoute` / `RoleRoute`) in `App.jsx` as needed.
- Extend `Layout` and shared components to match final portal navigation.
- Review the minimal non-production CORS addition in `backend/server.js` (appends `http://localhost:5173` only when `NODE_ENV !== 'production'` and `CLIENT_ORIGIN` is configured as an array). Ensure production `CLIENT_ORIGIN` includes the deployed React origin.

## 2. Anvi's Assigned Deliverables

- **API Modules:**
  - `frontend/src/api/resourcesApi.js` (`getResources`, `getResourceById`, `createResource`, `updateResource`, `patchResource`, `deleteResource`)
  - `frontend/src/api/reservationsApi.js` (`getReservations`, `getReservationById`, `createReservation`, `returnReservation`, `deleteReservation`)
- **Resources & Resource Management (`frontend/src/features/resources/`):**
  - `ResourcesCatalogPage.jsx`, `ResourceCard.jsx`, `ResourceFilters.jsx`, `ResourceManagerPage.jsx`, `resourcesRoutes.jsx`, `resources.css`
- **Reservations (`frontend/src/features/reservations/`):**
  - `ReservationsPage.jsx`, `ReserveModal.jsx`, `ReservationList.jsx`, `reservationsRoutes.jsx`, `reservations.css`
- **Backend Route Security Verified:**
  - `backend/routes/resourceRoutes.js`: `GET /` and `GET /:id` remain public; `POST /`, `PUT /:id`, `PATCH /:id`, and `DELETE /:id` enforce `authenticate` + `requireRole('library_admin', 'admin')`.
  - `backend/routes/reservationRoutes.js`: `router.use(authenticate)` protects all reservation endpoints; `reservationController.js` derives user identity/role from `req.user` and enforces ownership, duplicate prevention, availability checks, and max 2 active reservations.
