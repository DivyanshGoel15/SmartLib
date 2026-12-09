# SmartLib Test Suite

This root-level `tests/` directory organizes automated verification across frontend helpers, backend validation, Express integration, and end-to-end HTTP user journeys using Node's built-in `node --test` runner.

## Directory Structure

```text
tests/
├── README.md
├── helpers/
│   └── expressTestClient.cjs       # In-process Express app dispatcher + backend module resolver
├── frontend/
│   ├── apiClients.test.mjs         # Shared API client, Bearer JWT, 401 handling, exams/users/seats APIs, secret scan
│   └── resourceUtils.test.mjs      # Resource availability helpers, date/role formatters & shared academic constants
├── backend/
│   └── validationHardening.test.cjs # Request body/query type validation, exam/user rules & NoSQL injection guards
├── integration/
│   └── expressApp.test.cjs         # Health check, 401/404 handlers, dev CORS, 503 DB guard
└── e2e/
    └── userWorkflows.test.cjs      # End-to-end student, faculty, admin, resource, exam, and seat queue flows
```

## Running Tests

### Run the complete root test suite

```bash
node --test tests/frontend/*.mjs tests/backend/*.cjs tests/integration/*.cjs tests/e2e/*.cjs
```

Or via npm from the repository root:

```bash
npm run test:root
```

### Run individual suites

```bash
node --test tests/frontend/*.mjs
node --test tests/backend/*.cjs
node --test tests/integration/*.cjs
node --test tests/e2e/*.cjs
```

### Existing module suites

- **Backend suite (`93` tests):**
  ```bash
  cd backend && npm test
  ```
- **Anvi backend security suite (`11` tests):**
  ```bash
  cd backend && node --test test/anviResourcesReservationsSecurity.test.js
  ```
- **Frontend API module suite (`4` tests):**
  ```bash
  cd frontend && node --test tests/apiClientAndModules.test.mjs
  ```
- **Frontend production build verification:**
  ```bash
  cd frontend && npm run build
  ```
