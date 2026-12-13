# Backlog

## Features

- Volunteers sign in; the operator creates each association and its
  first volunteer.
- Volunteers manage the volunteers of their association.
- Volunteers register the members of their association.
- Volunteers add tools to the catalogue (name, category, condition).
- Anyone browses the catalogue.
- Demo mode with sample data and a "reset demo" button.

## Tooling

- Run ./check in CI on every push.
- Shorten the browser tests, which rebuild the Docker image on each
  run.
- ./check: run every stage and list all failures at the end; install
  the Playwright browser if missing.
- Pin prettier as a dev dependency of e2e/.

## Dependencies

- Drop the cross-spawn override once @hey-api/shared depends on
  cross-spawn 7.1.2 or later.
- Drop the js-yaml override once @hey-api/openapi-ts depends on
  js-yaml 5.
- Move to TypeScript 7 once typescript-eslint supports it.
