# Model

## State

The state: everything the app stores outside its domains.

- `greeting: /model/greeting`, in the database.
- `associations: set of /model/association`, in the database.

## Greeting

The welcome text of the Home page.

- `texts: map from /users/model/language to string`, the text in
  each language.

Invariants:
- [every-language] `texts` holds a text for each language.
- [not-empty] No text is empty.

## Association name

- A `string`.

Invariants:
- [form] 1 to 100 characters, with no Unicode whitespace at its start
  or end.

## Association

A neighbourhood association that lends tools to its members.

Entity:
- `name: /model/association-name`
- `managers: set of /users/model/account`, the accounts that
  manage it.

Invariants:
- [unique] No two associations have the same `name`, ignoring case by
  Unicode case folding.
- [managed] `managers` is not empty.
