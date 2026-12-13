# Backlog

## Features

- A signed-in user creates an association and becomes its first
  manager.
- Managers manage the managers of their association.
- Managers register the members of their association.
- Managers add tools to the catalogue (name, category, condition).
- Anyone browses the catalogue.
- Demo mode with sample data and a "reset demo" button.

## Maintenance

- Purge expired sessions from the database.

## Tooling

- Threat model: the CI supply chain (actions and packages run in
  CI).

## Dependencies

- Drop the cross-spawn override once @hey-api/shared depends on
  cross-spawn 7.1.2 or later.
- Drop the js-yaml override once @hey-api/openapi-ts depends on
  js-yaml 5.
- Move to TypeScript 7 once typescript-eslint supports it.
