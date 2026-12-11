# SmartLib Test Suite

This root-level `tests/` directory organizes automated verification across all layers of SmartLib (`CE2` backend, `FE` frontend, Express integration, and end-to-end flows).

## Directory Structure

```text
tests/
├── backend/       # Controller, validation, and role-authorization unit tests
├── frontend/      # API client, error normalizer, formatter, and secret-scan tests
├── integration/   # Express app routing, CORS allowlist, and health endpoint tests
├── e2e/           # Multi-step API workflow tests (auth -> protected routes -> rules)
└── README.md      # Test documentation and run commands
```

## Running Tests

From the repository root:

```bash
# Run all root-level tests (backend, frontend, integration, e2e)
npm run test:root

# Run CE2 backend suite + FE frontend suite
npm run test:all

# Run individual root test files
node --test tests/backend/validationAndAuth.test.cjs
node --test tests/frontend/clientAndFormatters.test.mjs
node --test tests/integration/expressCorsAndHealth.test.cjs
node --test tests/e2e/authAndPortalFlow.test.cjs
```
