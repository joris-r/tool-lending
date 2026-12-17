# Tool lending: operations

Initial state:
- [greeting] The greeting holds, for each language, the welcome text
  of /contents/home-page in that language.
- [no-associations] No association and no member are stored.

## Get greeting

Inputs:
- `language: /users/model/language`

Cases:
- [result] Result: `text: string`, the greeting's text in `language`.

## List associations

Inputs:
- `visitor: /users/model/visitor`
- `now: time`

Cases:
1. [signed-out] When `visitor` has no **signed-in account** at `now`.
2. [result] Otherwise:
   - Result: `associations: list of /model/association`, the
     associations whose managers hold the **signed-in account** of
     `visitor` at `now`, in the **alphabetical order** of their names.

## Create association

Inputs:
- `visitor: /users/model/visitor`
- `name: string`
- `now: time`

Cases:
1. [signed-out] When `visitor` has no **signed-in account** at `now`.
2. [invalid-name] When `name`, trimmed of Unicode whitespace, is not
   an /model/association-name.
3. [taken] When an association has `name` trimmed as its name,
   ignoring case as /model/association/unique does.
4. [created] Otherwise:
   - Effect: a new association `<association>` is stored: `name`
     trimmed, the **new slug** of `name` trimmed as its slug, and the
     **signed-in account** of `visitor` at `now` as its only manager.
   - Result: `association: /model/association`, `<association>`.

## Show association

Inputs:
- `visitor: /users/model/visitor`
- `slug: string`
- `now: time`

Cases:
1. [signed-out] When `visitor` has no **signed-in account** at `now`.
2. [not-managed] When `slug` has no **managed association** for
   `visitor` at `now`.
3. [result] Otherwise:
   - Result:
     - `association: /model/association`, that association;
     - `members: list of /model/member`, its members, in the
       **alphabetical order** of their names.

## Register member

Inputs:
- `visitor: /users/model/visitor`
- `slug: string`
- `name: string`
- `phone: string`, empty for none.
- `email: string`, empty for none.
- `confirmed: boolean`, whether a member with the **same name** may
  already exist.
- `now: time`

Cases:
1. [signed-out] When `visitor` has no **signed-in account** at `now`.
2. [not-managed] When `slug` has no **managed association** for
   `visitor` at `now`.
3. [invalid-name] When `name`, trimmed of Unicode whitespace, is not
   a /model/member-name.
4. [invalid-phone] When `phone`, trimmed of Unicode whitespace, is
   neither empty nor a /model/phone.
5. [invalid-email] When `email`, trimmed of Unicode whitespace, is
   neither empty nor a /model/email.
6. [namesake]
   - When all of:
     - `confirmed` is false;
     - a member of that association has the **same name** as `name`
       trimmed.
7. [registered] Otherwise:
   - Effect: a new member `<member>` of that association is stored,
     with `name` trimmed, `phone` trimmed, and `email` trimmed, each
     of `phone` and `email` none when empty.
   - Result: `member: /model/member`, `<member>`.
