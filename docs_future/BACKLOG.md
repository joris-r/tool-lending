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

- A dialog waits for the answer to its action: its buttons, `Annuler`
  included, are disabled until then. Today a removal can be cancelled
  after it was sent, and still happens. State it as a rule in
  `_ui/general.md`. One component shared by the two dialogs could hold
  it, and the keyboard accessibility of dialogs.
- Keyboard accessibility of dialogs: Escape closes, except while the
  dialog's action waits; focus stays inside, and returns to its
  element on close. Today the form behind an open dialog can still be
  submitted from the keyboard. The native `<dialog>` element does most
  of it, but the component tests need a stand-in for its
  `showModal()`.
- Registering a member without an answer refreshes the list, so that a
  retry does not add them twice.
- When a sign-out and the account read after it both get no answer, the
  Header says so: today it looks signed out while the session may still
  be open, which matters on a shared computer.
- The failure messages say that the action may have happened: today they
  say it cannot be done for now, even when only its answer was lost.
- A late answer changes nothing once its page is left: today a sign-in
  or a sign-up still goes to Home, and a "signed out" answer to a
  creation replaces the content of Page My associations opened again.
  A hook shared by the three pages could hold this and their
  `waiting` state.
- List the page texts of the associations pages in contents.md.
- Bring the older text to the current Dev43 form: in api.md, `Invalid:`
  and `Format:` in place of `Statements:`; the exact texts of
  contents.md in the UI; the unused tags of technical.md; `Purpose:` in
  users/README.md; `closes` in the two dialogs.

## Performance

- Index the start of the sessions, which the purge at each sign-in
  scans.

## Tooling

- Component tests no longer cite the operations of the server, which
  they cannot observe: five citations hide the loss of a backend test,
  e.g. of a 401.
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
