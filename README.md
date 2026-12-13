# Tool Lending

A web application for neighbourhood associations that lend tools:
volunteers register members and keep a catalogue of tools, and anyone
can browse it. French by default, English on request.

The specification is in [docs/](docs/README.md); planned work is in
[docs_future/BACKLOG.md](docs_future/BACKLOG.md).

## Run

With Docker, the database kept in the `tool-lending-data` volume:

```sh
docker build -t tool-lending .
docker run -p 127.0.0.1:8000:8000 -v tool-lending-data:/data tool-lending
# http://localhost:8000
```

In development, in two terminals:

```sh
cd backend && uv run python -m tool_lending.main   # API on :8000, database in tool-lending.db
cd frontend && npm install && npm run dev          # http://localhost:5173, /api proxied
```

After a change of the API, regenerate the frontend's types:
`cd frontend && npm run api:types`.

## Check

`./check` runs every check that must pass before a commit: linters,
type checks, the API, component and browser tests (the latter build
the Docker image), and the dependency audits. It needs uv, Node.js and
Docker, and the browser tests' packages (`cd e2e && npm install`); it
installs Playwright's Chromium when missing. GitHub Actions runs it on
every push.
