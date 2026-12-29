# Backlog

## Features

- Managers edit the members of their association.
- Managers add tools to the catalogue (name, category, condition).
- Anyone browses the catalogue.
- Managers rename their association.
- Managers manage the managers of their association.
- Managers delete their association.
- Demo mode with sample data and a "reset demo" button.

## Maintenance

- Keyboard accessibility of dialogs: Escape closes, except while the
  dialog's action waits; focus stays inside, and returns to its
  element on close. Today the form behind an open dialog can still be
  submitted from the keyboard. The native `<dialog>` element does most
  of it, but the component tests need a stand-in for its
  `showModal()`. One component shared by the two dialogs could hold it,
  and the disabled buttons while the action waits.
- `docs/api.md` is shorter, when an increment next changes it: the 404 of
  `[not-managed]`, written in three calls, as a default answer, and three
  cases of Sign in on one line.
- Registering a member without an answer refreshes the list, so that a
  retry does not add them twice. To decide: is it enough, or does the
  server also recognize the retry? The refresh can get no answer either,
  and two members may really have the same name.
- Creating an association without an answer refreshes the list: today a
  retry says that the name is taken, and the list still does not show
  it.
- Signing in or up without an answer refreshes the Header: today it can
  look signed out while the session is open.
- Signing up again after a lost answer says something true: today it
  says that the login is taken, as if by someone else.
- Consider a protocol in `docs/protocols.md` for the lost answers of
  registering a member (first), creating an association and signing up.
- A late answer to a first read never replaces a newer one: today the
  Header could look signed out just after a sign-in. Found by reading
  the code, not reproduced.
- When a sign-out and the account read after it both get no answer, the
  Header says so: today it looks signed out while the session may still
  be open, which matters on a shared computer.
- A late answer changes nothing once its page is left: today a sign-in
  or a sign-up still goes to Home, and a "signed out" answer to a
  creation replaces the content of Page My associations opened again.
  A hook shared by the three pages could hold this and their
  `waiting` state.
- When an association could not be shown at first, the "cannot be
  shown" message stays until the next answer: today a click on Sign out
  blanks the page meanwhile.
- When the browser is offline, the page of an association says that it
  cannot be shown: today it waits for the connection, without a message.
- The page of an association is not read again by itself when the
  network comes back, or the specification says so. This entry and the
  two above come from the defaults of TanStack Query (`App.tsx`).
- In the forms of member registration, sign-up, sign-in and association
  creation, each label sits close to its own field, as in the mockups:
  today it is too far from it.
- At 360 px wide, signed in and in English, the Header fits: today it
  overflows and cuts off the language button.
- A page loading in English never shows the French tab title or `lang`:
  today both are French until the script runs.
- Registering a member with `"confirmed": "yes"` answers 422, as
  specified: today the API accepts it.

## Performance

- Index the start of the sessions, which the purge at each sign-in
  scans.

## Tooling

- Component tests cover the removal dialog opened again on the same
  member while its removal waits, and two confirmations of a namesake
  waiting at once; pointless if the keyboard accessibility of dialogs
  makes both impossible.
- Component tests no longer cite the operations of the server, which
  they cannot observe: five citations hide the loss of a backend test,
  e.g. of a 401.
- An API test sends a POST both not declared as JSON and malformed:
  nothing checks that the 415 answer wins over the 422.
- Threat model: the CI supply chain (actions and packages run in
  CI).
- `./check` reports the slowest tests of each suite (pytest
  `--durations`).
- Run the API tests in parallel (pytest-xdist) before they reach their
  30 s budget: 21 s for 257 tests in December 2026.

## Dependencies

- Drop the cross-spawn override once @hey-api/shared depends on
  cross-spawn 7.1.2 or later.
- Drop the js-yaml override once @hey-api/openapi-ts depends on
  js-yaml 5.
- Move to TypeScript 7 once typescript-eslint supports it.
