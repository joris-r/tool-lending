# Users: operations

Initial state:
- [no-accounts] No account and no session are stored.
- [new-visitor] A browser that keeps nothing for the app is a visitor
  with no `language` and no `session`.

## Choose language

Inputs:
- `visitor: /users/model/visitor`
- `language: /users/model/language`

Cases:
- [chosen] Effect: `visitor`'s `language` is `language`.

## Get account

Inputs:
- `visitor: /users/model/visitor`
- `now: time`

Cases:
1. [signed-in] When `signed-in-account(visitor, now)` is an account:
   - Result: `login: optional /users/model/login`, its login.
2. [no-login] Otherwise:
   - Result: `login: optional /users/model/login`, none.

## Start session

Inputs:
- `visitor: /users/model/visitor`
- `account: /users/model/account`
- `now: time`

Cases:
- [started] Effect:
  - a new session `<session>` of `account` is stored, started at
    `now`, and `visitor`'s `session` is `<session>`;
  - every session `<old>` without `active(<old>, now)` is no longer
    stored, and each other visitor whose `session` is `<old>` has no
    `session`.

## Sign up

Inputs:
- `visitor: /users/model/visitor`
- `login: /users/model/login`
- `password: /users/model/password`
- `now: time`

Cases:
1. [taken] When an account has `login` in lower case as its login.
2. [created] Otherwise:
   - Effect:
     - a new account `<account>` is stored: `login` in lower case,
       `password`, no failures, no `locked_until`;
     - runs /users/operations/start-session with `visitor`,
       `<account>`, `now`.
   - Result: `login: /users/model/login`, the login of `<account>`.

## Sign in

Inputs:
- `visitor: /users/model/visitor`
- `login: string`
- `password: string`
- `now: time`

Cases:
1. [unknown] When no account has `login` in lower case as its login.
2. [locked] When the account `<account>` with `login` in lower case
   as its login has `locked(<account>, now)`.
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
     - runs /users/operations/start-session with `visitor`, that
       account, `now`.
   - Result: `login: /users/model/login`, the account's login.

## Sign out

Inputs:
- `visitor: /users/model/visitor`

Cases:
- [ended] Effect: `visitor`'s `session`, if any, is no longer stored,
  and no visitor has it as `session`.
