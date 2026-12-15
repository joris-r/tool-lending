# Operations

## Initial state

- [greeting] The greeting holds, for each language, the welcome text
  of /contents/home-page in that language.
- [no-associations] No association is stored.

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
   - Result: `names: list of /model/association-name`, the names of
     the associations whose managers hold the **signed-in account** of
     `visitor` at `now`, in alphabetical order ignoring case, each
     accented letter with its base letter; the order of names equal
     that way is free.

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
   - Effect: a new association is stored: `name` trimmed, with the
     **signed-in account** of `visitor` at `now` as its only manager.
   - Result: `name: /model/association-name`, its name.
