# Users: model

## Users

Meaning:
- Everything the domain stores.

Fields:
- `accounts: set of /users/model/account`, in the database.
- `sessions: set of /users/model/session`, in the database.
- `visitors: set of /users/model/visitor`, each kept by its own
  browser.

## Language

Meaning:
- A language the app's texts exist in.

Subset of:
- `string`

Invariants:
- [languages] `fr` or `en`.

## Visitor

Meaning:
- A browser using the app.

Entity:
- `language: optional /users/model/language`, the language the
  visitor chose; absent until they choose one.
- `session: optional /users/model/session`, the session its
  browser keeps; absent until a sign-up or a sign-in, and after a
  sign-out.

Definitions:
- [display-language] The **display language** of a visitor: its
  `language`, or `fr` when absent.
- [signed-in-account] The **signed-in account** of a visitor at a
  time `t`: the account of its `session`, when that session is stored
  and **active** at `t`; none otherwise.

## Login

Meaning:
- The name an account signs in with.

Subset of:
- `string`

Invariants:
- [form] 3 to 32 characters, each an ASCII letter, a digit, `.`, `_`
  or `-`.

## Password

Subset of:
- `string`

Invariants:
- [length] 8 to 256 characters.

## Account

Meaning:
- Someone who signed up.

Entity:
- `login: /users/model/login`
- `password: /users/model/password`
- `failures: integer`, the failed sign-ins since its last sign-in or
  lock.
- `locked_until: optional time`, when its last lock ends.

Invariants:
- [lower-case] Its `login` is in lower case.
- [unique] No two accounts have the same `login`.
- [failures] `failures` is 0 to 9.

Definitions:
- [locked] An account **locked** at a time `t`: one whose
  `locked_until` is after `t`.

## Session

Meaning:
- A sign-in, held by one browser.

Entity:
- `account: /users/model/account`, the account it acts as.
- `started: time`, when it was created.

Definitions:
- [active] A session **active** at a time `t`: one `started` less
  than 30 days before `t`.
