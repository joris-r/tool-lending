# Operations

## General

The frontend runs in the visitor's browser and calls the API on the
server: JSON in answer.

- [public] Anyone runs every operation.
- [framing] Every answer forbids browsers to show it inside a frame.
- [nosniff] Every answer forbids browsers to read it as another type
  than the one it declares.
- [json] A `POST` request to the API whose body is not declared as
  JSON (`Content-Type: application/json`): refused, 415.
- [malformed] Any other request to the API with an input missing or
  not of its type: refused, 422.
- [refused] A refused operation changes nothing; when this document
  names its error, it answers `{"error": "<error>"}`.
- [unknown-language] A language kept by the browser that is not a
  /model/language is read as no `language`.
- [unknown-session] A session kept by the browser that is not stored,
  or not **active**, is read as no `session`.

## Initial state

- [greeting] The greeting holds, for each language, the welcome text
  of /contents/home-page in that language.
- [no-accounts] No account and no session are stored.
- [new-visitor] A browser that keeps nothing for the app is a visitor
  with no `language` and no `session`.

## Show app

HTTP: `GET /`, `GET /signup`, `GET /signin`.

- [result] Answers 200 with the frontend, as HTML.

## Get greeting

HTTP: `GET /api/greeting?language=<language>`.

Inputs:
- `language: /model/language`

Cases:
- [result] Answers 200 with `{"text": "<text>"}`, the greeting's
  text in that language.

## Choose language

Runs in the browser, without a request.

Inputs:
- `language: /model/language`

Cases:
- [chosen] The visitor's `language` is the input.

Then:
- [kept] After no refusal, the visitor's `language` stays the same
  for the next visits of its browser, until it chooses again or the
  browser drops it.

## Get account

HTTP: `GET /api/account`.

Cases:
- [signed-in] The visitor has a **signed-in account**: answers 200
  with `{"login": "<login>"}`, its login.
- [signed-out] Otherwise: answers 200 with `{"login": null}`.

## Sign up

HTTP: `POST /api/signup` with `{"login": "alice", "password":
"correct horse"}`.

Inputs:
- `login: /model/login`
- `password: /model/password`

Cases:
1. [taken] An account has `login` in lower case as its login:
   refused, 409, error `login-taken`.
2. [created] Otherwise:
   - a new account `<account>` is stored: `login` in lower case,
     `password`, no failures, no `locked_until`;
   - a new session `<session>` of `<account>` is stored, started now;
   - the visitor's `session` is `<session>`;
   - answers 201 with `{"login": "<login>"}`, the login of
     `<account>`.

## Sign in

HTTP: `POST /api/signin` with `{"login": "alice", "password":
"correct horse"}`.

Inputs:
- `login: string`
- `password: string`

Cases:
1. [unknown] No account has `login` in lower case as its login:
   refused, 401, error `wrong-credentials`.
2. [locked] That account is **locked**: refused, 429, error `locked`.
3. [wrong] `password` is not its password:
   - its `failures` grows by one; when it would reach 10, `failures`
     is 0 and `locked_until` is 15 minutes from now;
   - answers 401 with `{"error": "wrong-credentials"}`.
4. [signed-in] Otherwise:
   - its `failures` is 0;
   - a new session `<session>` of the account is stored, started now;
   - the visitor's `session` is `<session>`;
   - answers 200 with `{"login": "<login>"}`, the account's login.

## Sign out

HTTP: `POST /api/signout` with `{}`.

Cases:
- [ended] The visitor's `session`, if any, is no longer stored, and
  the visitor has no `session`; answers 204.
