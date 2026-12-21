# Tool lending: migrations

## Association slugs

Earlier:
- the state has no `members`.
- associations have no `slug`.

Cases:
- [slugs] Effect:
  - `members` is empty;
  - each association `<association>` has a `slug`, given one
    association at a time, each `<a>` before each `<b>` only when `<a>`'s
    `name` comes before `<b>`'s, or is equal to it, compared ignoring
    case, each letter with a diacritic as its base letter:
    - `<base>` is `<association>`'s `name` in lower case, each letter
      with a diacritic as its base letter, each run of other
      characters than ASCII letters and ASCII digits as one `-`,
      without `-` at its start or end, then cut to its first 60
      characters and again without `-` at its end; `association` when
      that is empty;
    - the `slug` is `<base>` when no slug given before it is `<base>`;
      otherwise `<base>` followed by `-<n>`, with `<n>` the smallest
      integer from 2 that makes a slug not given before it.

## Greeting removal

After:
- /migrations/association-slugs

Earlier:
- the state has `greeting`, a welcome text for each language.

Cases:
- [removed] Effect: `greeting` is no longer stored.

## Member ids

After:
- /migrations/greeting-removal

Earlier:
- members have no `id`.

Cases:
- [ids] Effect: each member has an `id`, any integer that no other
  member has.
