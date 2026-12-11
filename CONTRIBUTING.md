# Contributing to SmartLib

## Repository Structure

- **`CE1/`** — Initial vanilla HTML/CSS/JS + backend evaluation build.
- **`CE2/`** — Express + Mongoose backend (MVC: `config/`, `controllers/`, `middleware/`, `models/`, `routes/`, `utils/`).
- **`FE/`** — React + Vite + Tailwind CSS v4 frontend.
- **`tests/`** — Root-level organized test suite (`backend/`, `frontend/`, `integration/`, `e2e/`).

## Developer Ownership

- **Divyansh:** Frontend architecture, Tailwind design system (`FE/src/styles/`), shared `ui/`/`feedback/`/`layout/` components, Axios `client.js`, `AuthContext`, public auth pages, `StudentDashboardPage`, and `CE2/server.js` CORS.
- **Anvi:** `resourcesApi.js`, `reservationsApi.js`, `FE/src/features/resources/`, `FE/src/features/reservations/`, and corresponding `CE2` routes/controllers/security.
- **Divyanjali:** `usersApi.js`, `examsApi.js`, `seatsApi.js`, `FE/src/features/admin-portal/`, `FE/src/features/faculty-portal/`, `FE/src/features/seats/`.

## Coding & Security Conventions

1. Use `FE/src/api/client.js` for all API calls — never hardcode API URLs or send `x-admin-secret` from React.
2. Store JWTs exclusively in `sessionStorage` under `"smartlibToken"`.
3. Never commit `.env` files, `node_modules/`, or `dist/` build artifacts.
4. Work on feature/refactor branches and verify `npm run test:all` and `npm run build:frontend` before merging to `main`.
