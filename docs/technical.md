# Tool lending: technical

Stack:
- Backend: Python 3.14, FastAPI, served by Uvicorn. SQLite, in the
  file named by `DATABASE_PATH`, through SQLAlchemy 2; schema and data
  changes are Alembic migrations, applied at start.
- Frontend: React, TypeScript in strict mode, built by Vite. TanStack
  Query for the API calls, React Router for the pages, react-i18next
  for the texts.
- One Docker image, built by a `Dockerfile` at the root, behind the
  host's reverse proxy, which terminates HTTPS.
- Configuration by environment variables only: `HOST`, `PORT`,
  `DATABASE_PATH` and `FAST_PASSWORD_HASH`.

Architecture:
- The frontend is a single-page application; it calls the backend's
  JSON API under `/api/`, and the backend serves its build for every
  other path.
- The operations run on the backend.
- [!single-process] The backend runs in a single process; the
  operations that read then write rely on it to run one at a time.
- /users/operations/choose-language runs on the frontend.
- `backend/` (package `backend/src/tool_lending/`, tests in
  `backend/tests/`), `frontend/` (sources in `frontend/src/`, texts in
  `frontend/src/locales/`), `e2e/` for the browser tests.

Conventions:
- Code, identifiers and documentation in English; every displayed
  text exists in French and English.
- The specification states the exact texts only in
  [contents.md](contents.md) and as quoted in `_ui/`; other messages
  are free, in `display-language(visitor)`.
- The frontend's API types are generated from the backend's OpenAPI
  schema.
- [!escaping] Every value is rendered through React's escaping; no raw
  HTML.
- [!password-hash] Passwords are stored only as Argon2id hashes, by
  argon2-cffi with its default parameters; with `FAST_PASSWORD_HASH`
  set to `1`, with its cheapest parameters, for the tests only.
- [!session-token] A session cookie holds a random token of 256 bits;
  the database stores only the token's SHA-256 hash.
- [!member-id] The database never gives a member the `id` of a
  removed one (SQLite `AUTOINCREMENT`).
- Backend dependencies managed by uv, with `uv.lock` committed;
  frontend and browser tests by npm, with `package-lock.json`
  committed.

Test levels:
- API: pytest and FastAPI's test client, on a fresh database per
  test; it observes the operations, their results and the state, and
  cannot observe the browser.
- Component: Vitest and Testing Library, the API mocked; it observes
  the display and the triggers of each element of `_ui/`, and cannot
  observe the server.
- Browser: Playwright on Chromium, through the built image's server;
  it observes the scenarios and the display, and cannot observe the
  state but through the pages.

Test budget:
- API: at most 30 s on 8 cores (i7-4790K).
- Component: at most 30 s on 8 cores (i7-4790K).
- Browser: at most 1 min on 8 cores (i7-4790K).

Checks:
- Full: `./check` at the root, running:
  - backend: Ruff (lint and format check), mypy in strict mode, pytest,
    and `pip-audit` as the dependency audit;
  - frontend: `tsc --noEmit`, ESLint, Prettier in check mode, Vitest,
    the API types check, which fails when they are out of date, and
    `npm audit --audit-level=high` as the dependency audit;
  - the browser tests.
- [!every-commit] `./check` must pass before every commit; GitHub
  Actions runs it on every push.
