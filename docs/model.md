# Tool lending: model

## State

Meaning:
- The state: everything the app stores outside its domains.

Fields:
- `greeting: /model/greeting`, in the database.
- `associations: set of /model/association`, in the database.
- `members: set of /model/member`, in the database.

Definitions:
- [alphabetical] `alphabetical(a: string, b: string): boolean`: `a`
  comes before `b`, or is equal to it, when compared ignoring case,
  each letter with a diacritic as its base letter.

## Greeting

Meaning:
- The welcome text of the Home page.

Fields:
- `texts: map from /users/model/language to string`, the text in
  each language.

Invariants:
- [every-language] `texts` holds a text for each language.
- [not-empty] No text is empty.

## Association name

Subset of:
- `string`

Invariants:
- [form] 1 to 100 characters, with no Unicode whitespace at its start
  or end.

## Association slug

Meaning:
- The part of an association's address that names it.

Subset of:
- `string`

Invariants:
- [form] 1 to 70 characters, each an ASCII lower-case letter, a digit
  or `-`; no `-` at its start or end, and never two in a row.

## Association

Meaning:
- A neighbourhood association that lends tools to its members.

Entity:
- `name: /model/association-name`
- `slug: /model/association-slug`
- `managers: set of /users/model/account`, the accounts that
  manage it.

Invariants:
- [unique] No two associations have the same `name`, ignoring case by
  Unicode case folding.
- [unique-slug] No two associations have the same `slug`.
- [managed] `managers` is not empty.

Definitions:
- [base-slug] `base-slug(name: /model/association-name): /model/association-slug`:
  `name` in lower case, each letter with a diacritic as its base letter, each run of other
  characters than ASCII letters and ASCII digits as one `-`, without
  `-` at its start or end, then cut to its first 60 characters and
  again without `-` at its end; `association` when that is empty.
- [new-slug] `new-slug(name: /model/association-name, associations: set of /model/association): /model/association-slug`:
  `base-slug(name)` when no association of `associations` has it as
  `slug`; otherwise `base-slug(name)` followed by `-<n>`, with `<n>`
  the smallest integer from 2 that makes a `slug` no association of
  `associations` has.
- [managed-association] `managed-association(slug: string, visitor: /users/model/visitor, t: time, associations: set of /model/association): optional /model/association`:
  the association of `associations` with `slug` as its `slug`, when
  its `managers` hold `signed-in-account(visitor, t)`; none
  otherwise.

## Member name

Subset of:
- `string`

Invariants:
- [form] 1 to 100 characters, with no Unicode whitespace at its start
  or end.

## Phone

Meaning:
- A phone number, as the manager writes it.

Subset of:
- `string`

Invariants:
- [form] 1 to 30 characters, with no Unicode whitespace at its start
  or end.

## Email

Subset of:
- `string`

Invariants:
- [form] 3 to 254 characters, no Unicode whitespace, and exactly one
  `@`, with at least one character before it and one after it.

## Member

Meaning:
- Someone who borrows the tools of an association; a record, not an
  account.

Entity:
- `association: /model/association`, the association it belongs to.
- `name: /model/member-name`
- `phone: optional /model/phone`
- `email: optional /model/email`

Definitions:
- [same-name] `same-name(a: string, b: string): boolean`: `a` and `b`
  are equal ignoring case by Unicode case folding.
