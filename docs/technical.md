# Technical

## Stack

- One Docker image, built by a `Dockerfile` at the root, behind the
  host's reverse proxy, which terminates HTTPS.
- Backend: Python 3.14, FastAPI, served by Uvicorn. It answers the
  JSON API under `/api/`, and serves the frontend's build for every
  other path.
- Frontend: a single-page application in React, TypeScript in strict
  mode, built by Vite. TanStack Query for the API calls, React Router
  for the pages, react-i18next for the texts.
- The frontend's API types are generated from the backend's OpenAPI
  schema, and the check fails when they are out of date.
- Every value is rendered through React's escaping; no raw HTML.
- SQLite, in the file named by `DATABASE_PATH`, through SQLAlchemy 2;
  schema and data changes are Alembic migrations, applied at start.
- [!password-hash] Passwords are stored only as Argon2id hashes, by
  argon2-cffi with its default parameters; with `FAST_PASSWORD_HASH`
  set to `1`, with its cheapest parameters, for the tests only.
- [!session-cookie] The browser keeps its session in a cookie,
  `HttpOnly`, `Secure` and `SameSite=Strict`, holding a random token
  of 256 bits; the database stores only the token's SHA-256 hash.
- Configuration by environment variables only: `HOST`, `PORT`,
  `DATABASE_PATH` and `FAST_PASSWORD_HASH`.

## Conventions

- Layout: `backend/` (package `backend/src/tool_lending/`, tests in
  `backend/tests/`), `frontend/` (sources in `frontend/src/`, texts in
  `frontend/src/locales/`), `e2e/` for the browser tests.
- Code, identifiers and documentation in English; every displayed
  text exists in French and English.
- The specification states the exact texts only in
  [contents.md](contents.md) and as quoted in `ui.md`; other messages
  are free, in the **display language**.
- Backend dependencies managed by uv, with `uv.lock` committed;
  frontend and browser tests by npm, with `package-lock.json`
  committed.

## Test and quality policy

- Test levels:
  - API: the operations, their results and the state, with pytest and
    FastAPI's test client, on a fresh database per test.
  - Component: the display and the triggers of each element of
    `ui.md`, with Vitest and Testing Library, the API mocked.
  - Browser: the scenarios and the display through the built image's
    server, with Playwright on Chromium.
- `./check` at the root runs, and must pass before every commit:
  - backend: Ruff (lint and format check), mypy in strict mode, pytest,
    and `pip-audit` as the dependency audit;
  - frontend: `tsc --noEmit`, ESLint, Prettier in check mode, Vitest,
    the API types check, and `npm audit --audit-level=high` as the
    dependency audit;
  - the browser tests.
- GitHub Actions runs `./check` on every push.
