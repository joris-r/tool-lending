# Common: technical

Stack:
- One Docker image, built by a `Dockerfile` at the root, behind the
  host's reverse proxy, which terminates HTTPS.

Architecture:
- The frontend is a single-page application; it calls the backend's
  JSON API under `/api/`, and the backend serves its build for every
  other path.
- `backend/` (package `backend/src/tool_lending/`, tests in
  `backend/tests/`), `frontend/` (sources in `frontend/src/`, texts in
  `frontend/src/locales/`), `e2e/` for the browser tests.

Channels:
- [!frontend-backend] Frontend to Backend, over HTTP, through Browser,
  which adds the session cookie: a request or its answer may be lost, or
  late without limit; two requests may arrive in another order; a read may
  be sent more than once.
- [!backend-browser] Backend to Browser, by the cookies of its answers:
  lost or late as they are.
- [!frontend-browser] Frontend to Browser, by the storage of the browser:
  its later changes do not reach a page already loaded; the browser may
  refuse to store.
- [!browser-frontend] Browser to Frontend, as a page loads: the language
  the browser keeps, or none when it refuses the read, read at once,
  before the frontend shows anything.

Conventions:
- Code, identifiers and documentation in English; every displayed
  text exists in French and English.
- Dependencies of the browser tests managed by npm, with
  `package-lock.json` committed.
- [!every-commit] GitHub Actions runs `./check`, dependency audits
  included, on every push.

Test levels:
- API: pytest and FastAPI's test client, on a fresh database per
  test; it observes the operations of the Backend, their results and
  its state, and cannot observe the browser.
- Component: Vitest and Testing Library, the API mocked; it observes
  the display and the triggers of each element of `_ui/`, and the
  language given to and read from the storage of the browser, and cannot
  observe the server.
- Browser: Playwright on Chromium, through the built image's server;
  it observes the scenarios, the display and the cookies the browser
  keeps, and cannot observe the state of the Backend but through the
  pages.

Test budget:
- API: at most 30 s on 8 cores (i7-4790K).
- Component: at most 30 s on 8 cores (i7-4790K).
- Browser: at most 1 min on 8 cores (i7-4790K).

Checks:
- Full: `./check` at the root, which must pass before every commit,
  running:
  - backend: Ruff (lint and format check), mypy in strict mode, pytest,
    and `pip-audit` as the dependency audit;
  - frontend: `tsc --noEmit`, ESLint, Prettier in check mode, Vitest,
    the API types check, which fails when they are out of date, and
    `npm audit --audit-level=high` as the dependency audit;
  - the browser tests.

## Backend

Carries the stored data.

Instances:
- one

Stack:
- Python 3.14, FastAPI, served by Uvicorn.
- SQLite, in the file named by `DATABASE_PATH`, through SQLAlchemy 2;
  schema and data changes are Alembic migrations, applied at start.
- Configuration by environment variables only: `HOST`, `PORT`,
  `DATABASE_PATH` and `FAST_PASSWORD_HASH`.

Conventions:
- The backend runs in a single process; the operations that read then
  write rely on it to run one at a time.
- [!password-hash] Passwords are stored only as Argon2id hashes, by
  argon2-cffi with its default parameters; with `FAST_PASSWORD_HASH`
  set to `1`, with its cheapest parameters, for the tests only.
- [!session-token] A session cookie holds a random token of 256 bits;
  the database stores only the token's SHA-256 hash.
- Dependencies managed by uv, with `uv.lock` committed.

## Browser

Carries what its pages share: the session cookie and the chosen language.

Instances:
- one per browser

## Frontend

Carries what a page shows, what is typed in it, and its language.

Instances:
- one per page open

Stack:
- React, TypeScript in strict mode, built by Vite.
- TanStack Query for the API calls, React Router for the pages,
  react-i18next for the texts.

Conventions:
- The API types are generated from the backend's OpenAPI schema.
- [!escaping] Every value is rendered through React's escaping; no raw
  HTML.
- Dependencies managed by npm, with `package-lock.json` committed.
