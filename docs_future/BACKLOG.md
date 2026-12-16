# Backlog

## Features

- Managers rename their association.
- Managers delete their association.
- Managers manage the managers of their association.
- Managers edit and remove the members of their association.
- Managers add tools to the catalogue (name, category, condition).
- Anyone browses the catalogue.
- Demo mode with sample data and a "reset demo" button.

## Maintenance

- List the page texts of the associations pages in contents.md.
- State in technical.md that the backend runs in a single process,
  which the lock of the read-then-write operations relies on.

## Performance

- Index the start of the sessions, which the purge at each sign-in
  scans.

## Tooling

- Threat model: the CI supply chain (actions and packages run in
  CI).
- `./check` reports the slowest tests of each suite (pytest
  `--durations`).

## Dependencies

- Drop the cross-spawn override once @hey-api/shared depends on
  cross-spawn 7.1.2 or later.
- Drop the js-yaml override once @hey-api/openapi-ts depends on
  js-yaml 5.
- Move to TypeScript 7 once typescript-eslint supports it.
