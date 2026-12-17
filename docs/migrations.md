# Tool lending: migrations

## Association slugs

Earlier:
- the state has no `members`.
- associations have no `slug`.

Cases:
- [slugs] Effect:
  - `members` is empty;
  - each association has as `slug` the **new slug** of its `name`,
    given one association at a time, in the **alphabetical order**
    of their names, each against the slugs given before it.
