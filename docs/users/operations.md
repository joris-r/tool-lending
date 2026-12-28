# Users: operations

Default part:
- /common/technical/backend

Initial state:
- [no-accounts] No account and no session are stored.
- [new-visitor] A browser that keeps nothing for the app, or no longer
  does, has no `token` and no `language`.
- [page-language] A page starts with
  `display-language(<language>)` as its `display.language`, `<language>`
  being the one its browser keeps when it loads.

## Choose language

Part:
- /common/technical/frontend

Inputs:
- `language: /users/model/language`

Cases:
- [chosen] Effect: `display.language` is `language`.

## Keep language

Part:
- /common/technical/browser

Inputs:
- `language: /users/model/language`

Cases:
- [kept] Effect: `kept.language` is `language`.

## Keep token

Part:
- /common/technical/browser

Inputs:
- `token: string`

Cases:
- [kept] Effect: `kept.token` is `token`.

## Forget token

Part:
- /common/technical/browser

Cases:
- [forgotten] Effect: `kept.token` is none.

## Get account

Inputs:
- `session: optional /users/model/session`
- `now: time`

Cases:
1. [signed-in] When `signed-in-account(session, now)` is an account:
   - Result: `login: optional /users/model/login`, its login.
2. [no-login] Otherwise:
   - Result: `login: optional /users/model/login`, none.

## Start session

Inputs:
- `token: string`
- `account: /users/model/account`
- `now: time`

Cases:
- [started] When no session has `token`:
  - Effect:
    - a new session of `account` is stored, with `token`, started at
      `now`;
    - every session `<old>` without `active(<old>, now)` is deleted.

## Sign up

Inputs:
- `login: /users/model/login`
- `password: /users/model/password`
- `now: time`

Cases:
1. [taken] When an account has `login` in lower case as its login.
2. [created] Otherwise:
   - Effect:
     - a new account `<account>` is stored: `login` in lower case,
       `password`, no failures, no `locked_until`;
     - runs /users/operations/start-session with `<token>`,
       `<account>`, `now`, `<token>` being any string that no session
       has as its `token`.
   - Result:
     - `login: /users/model/login`, the login of `<account>`;
     - `token: string`, `<token>`.

## Sign in

Inputs:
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
     - runs /users/operations/start-session with `<token>`, that
       account, `now`, `<token>` being any string that no session has as
       its `token`.
   - Result:
     - `login: /users/model/login`, the account's login;
     - `token: string`, `<token>`.

## Sign out

Inputs:
- `session: optional /users/model/session`

Cases:
- [ended] Effect: `session`, if any, is deleted.
