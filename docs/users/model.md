# Users: model

## Users

Part:
- /common/technical/backend

State:
- `accounts: set of /users/model/account`
- `sessions: set of /users/model/session`

Invariants:
- [unique-token] No two sessions have the same `token`.

## Kept

What a browser keeps, shared by its pages.

Part:
- /common/technical/browser

State:
- `token: optional string`, the last one it was given, whose session may
  have ended since; none before the first, and once forgotten.
- `language: optional /users/model/language`, the last one it was
  given.

## Display

Part:
- /common/technical/frontend

State:
- `language: /users/model/language`, the one the page is shown in.

## Language

A language the app's texts exist in.

Subset of:
- `string`

Invariants:
- [languages] `fr` or `en`.

Definitions:
- [display-language] `display-language(kept: optional /users/model/language): /users/model/language`:
  `kept`, or `fr` when none.

## Login

The name an account signs in with.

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

Someone who signed up.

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
- [locked] `locked(account: /users/model/account, t: time): boolean`:
  `account.locked_until` is after `t`.

## Session

A sign-in, held by one browser.

Entity:
- `token: string`, the secret its browser keeps.
- `account: /users/model/account`, the account it acts as.
- `started: time`, when it was created.

Definitions:
- [active] `active(session: /users/model/session, t: time): boolean`:
  `session.started` is less than 30 days before `t`.
- [signed-in-account] `signed-in-account(session: optional /users/model/session, t: time): optional /users/model/account`:
  `session.account`, when `session` is not none and
  `active(session, t)`; none otherwise.
