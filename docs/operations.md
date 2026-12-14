# Operations

## Initial state

- [greeting] The greeting holds, for each language, the welcome text
  of /contents/home-page in that language.
- [no-accounts] No account and no session are stored.
- [no-associations] No association is stored.
- [new-visitor] A browser that keeps nothing for the app is a visitor
  with no `language` and no `session`.

## Get greeting

Inputs:
- `language: /model/language`

Cases:
- [result] Result: `text: string`, the greeting's text in `language`.

## Choose language

Inputs:
- `visitor: /model/visitor`
- `language: /model/language`

Cases:
- [chosen] Effect: `visitor`'s `language` is `language`.

## Get account

Inputs:
- `visitor: /model/visitor`
- `now: time`

Cases:
1. [signed-in] When `visitor` has a **signed-in account** at `now`:
   - Result: `login: optional /model/login`, its login.
2. [signed-out] Otherwise:
   - Result: `login: optional /model/login`, none.

## Start session

Inputs:
- `visitor: /model/visitor`
- `account: /model/account`
- `now: time`

Cases:
- [started] Effect: a new session `<session>` of `account` is stored,
  started at `now`, and `visitor`'s `session` is `<session>`.

## Sign up

Inputs:
- `visitor: /model/visitor`
- `login: /model/login`
- `password: /model/password`
- `now: time`

Cases:
1. [taken] When an account has `login` in lower case as its login.
2. [created] Otherwise:
   - Effect:
     - a new account `<account>` is stored: `login` in lower case,
       `password`, no failures, no `locked_until`;
     - runs /operations/start-session with `visitor`, `<account>`,
       `now`.
   - Result: `login: /model/login`, the login of `<account>`.

## Sign in

Inputs:
- `visitor: /model/visitor`
- `login: string`
- `password: string`
- `now: time`

Cases:
1. [unknown] When no account has `login` in lower case as its login.
2. [locked] When the account with `login` in lower case as its login
   is **locked** at `now`.
3. [lock]
   - When all of:
     - `password` is not that account's password;
     - its `failures` is 9.
   - Effect: its `failures` is 0 and its `locked_until` is 15 minutes
     after `now`.
4. [wrong] When `password` is not that account's password:
   - Effect: its `failures` grows by one.
5. [signed-in] Otherwise:
   - Effect:
     - that account's `failures` is 0;
     - runs /operations/start-session with `visitor`, that account,
       `now`.
   - Result: `login: /model/login`, the account's login.

## Sign out

Inputs:
- `visitor: /model/visitor`

Cases:
- [ended] Effect: `visitor`'s `session`, if any, is no longer stored,
  and `visitor` has no `session`.

## List associations

Inputs:
- `visitor: /model/visitor`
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
- `visitor: /model/visitor`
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
