# Model

## State

The state: everything the app stores.

- `greeting: /model/greeting`, in the database.
- `accounts: set of /model/account`, in the database.
- `sessions: set of /model/session`, in the database.
- `associations: set of /model/association`, in the database.
- `visitors: set of /model/visitor`, each kept by its own browser.

## Language

A language the app's texts exist in.

- A `string`.

Invariants:
- [languages] `fr` or `en`.

## Visitor

A browser using the app.

Entity:
- `language: optional /model/language`, the language the visitor
  chose; absent until they choose one.
- `session: optional /model/session`, the session its browser keeps;
  absent while signed out.

Definitions:
- [display-language] The **display language** of a visitor: its
  `language`, or `fr` when absent.
- [signed-in-account] The **signed-in account** of a visitor at a
  time `t`: the account of its `session`, when that session is stored
  and **active** at `t`; none otherwise.

## Greeting

The welcome text of the Home page.

- `texts: map from /model/language to string`, the text in each
  language.

Invariants:
- [every-language] `texts` holds a text for each language.
- [not-empty] No text is empty.

## Login

The name an account signs in with.

- A `string`.

Invariants:
- [form] 3 to 32 characters, each an ASCII letter, a digit, `.`, `_`
  or `-`.

## Password

- A `string`.

Invariants:
- [length] 8 to 256 characters.

## Account

Someone who signed up.

Entity:
- `login: /model/login`
- `password: /model/password`, held as in
  /technical/stack/password-hash.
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

A sign-in, held by one browser.

Entity:
- `account: /model/account`, the account it acts as.
- `started: time`, when it was created.

Definitions:
- [active] A session **active** at a time `t`: one `started` less
  than 30 days before `t`.

## Association name

- A `string`.

Invariants:
- [form] 1 to 100 characters, with no Unicode whitespace at its start
  or end.

## Association

A neighbourhood association that lends tools to its members.

Entity:
- `name: /model/association-name`
- `managers: set of /model/account`, the accounts that manage it.

Invariants:
- [unique] No two associations have the same `name`, ignoring case by
  Unicode case folding.
- [managed] `managers` is not empty.
