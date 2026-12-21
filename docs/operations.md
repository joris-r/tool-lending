# Tool lending: operations

Initial state:
- [no-associations] No association and no member are stored.

## List associations

Inputs:
- `visitor: /users/model/visitor`
- `now: time`

Cases:
1. [signed-out] When `signed-in-account(visitor, now)` is none.
2. [result] Otherwise:
   - Result: `associations: list of /model/association`, the
     associations whose managers hold
     `signed-in-account(visitor, now)`, each `<a>` before each `<b>`
     only when `alphabetical(<a>.name, <b>.name)`.

## Create association

Inputs:
- `visitor: /users/model/visitor`
- `name: string`
- `now: time`

Cases:
1. [signed-out] When `signed-in-account(visitor, now)` is none.
2. [invalid-name] When `name`, trimmed of Unicode whitespace, is not
   an /model/association-name.
3. [taken] When an association has `name` trimmed as its name,
   ignoring case as /model/association/unique does.
4. [created] Otherwise:
   - Effect: a new association `<association>` is stored: `<name>`,
     `name` trimmed, as its name,
     `readable-slug(<name>)` as its slug when that is a slug no
     association has, otherwise any slug no association has, and
     `signed-in-account(visitor, now)` as its only manager.
   - Result: `association: /model/association`, `<association>`.

## Show association

Inputs:
- `visitor: /users/model/visitor`
- `slug: string`
- `now: time`

Cases:
1. [signed-out] When `signed-in-account(visitor, now)` is none.
2. [not-managed] When
   `managed-association(slug, visitor, now, state.associations)` is
   none.
3. [result] Otherwise:
   - Result:
     - `association: /model/association`, that association;
     - `members: list of /model/member`, its members, each `<a>`
       before each `<b>` only when `alphabetical(<a>.name, <b>.name)`.

## Register member

Inputs:
- `visitor: /users/model/visitor`
- `slug: string`
- `name: string`
- `phone: string`, empty for none.
- `email: string`, empty for none.
- `confirmed: boolean`, whether a member whose name is
  `same-name` as `name` may already exist.
- `now: time`

Cases:
1. [signed-out] When `signed-in-account(visitor, now)` is none.
2. [not-managed] When
   `managed-association(slug, visitor, now, state.associations)` is
   none.
3. [invalid-name] When `name`, trimmed of Unicode whitespace, is not
   a /model/member-name.
4. [invalid-phone] When `phone`, trimmed of Unicode whitespace, is
   neither empty nor a /model/phone.
5. [invalid-email] When `email`, trimmed of Unicode whitespace, is
   neither empty nor a /model/email.
6. [namesake]
   - When all of:
     - `confirmed` is false;
     - a member `<member>` of that association has
       `same-name(<member>.name, <name>)`, `<name>` being `name`
       trimmed.
7. [registered] Otherwise:
   - Effect: a new member `<member>` of that association is stored,
     with `name` trimmed, `phone` trimmed, and `email` trimmed, each
     of `phone` and `email` none when empty, and as its `id` any
     integer that no member has.
   - Result: `member: /model/member`, `<member>`.

## Remove member

Inputs:
- `visitor: /users/model/visitor`
- `slug: string`
- `id: integer`
- `now: time`

Cases:
1. [signed-out] When `signed-in-account(visitor, now)` is none.
2. [not-managed] When
   `managed-association(slug, visitor, now, state.associations)` is
   none.
3. [unknown-member] When no member of that association has `id` as
   its `id`.
4. [removed] Otherwise:
   - Effect: that member is no longer stored.
