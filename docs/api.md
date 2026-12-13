# API

## General

The frontend runs in the visitor's browser and calls the API on the
server: JSON in answer. Each request runs its operation with
`visitor` the visitor of its browser, and `now` the server's clock
when the request arrives.

- [framing] Every answer forbids browsers to show it inside a frame.
- [nosniff] Every answer forbids browsers to read it as another type
  than the one it declares.
- [json] A `POST` request to the API whose body is not declared as
  JSON (`Content-Type: application/json`): refused, 415; no operation
  runs.
- [malformed] Any other request to the API with an input missing or
  not of its type: refused, 422; no operation runs.
- [refused] An answer naming an error reads `{"error": "<error>"}`.

## Get greeting

`GET /api/greeting?language=<language>` runs /operations/get-greeting.

- [result] 200 with `{"text": "<text>"}`.

## Get account

`GET /api/account` runs /operations/get-account.

Answers, by case:
- [signed-in] 200 with `{"login": "<login>"}`.
- [signed-out] 200 with `{"login": null}`.

## Sign up

`POST /api/signup` with `{"login": "alice", "password": "correct
horse"}` runs /operations/sign-up.

Answers, by case:
- [taken] 409, error `login-taken`.
- [created] 201 with `{"login": "<login>"}`.

## Sign in

`POST /api/signin` with `{"login": "alice", "password": "correct
horse"}` runs /operations/sign-in.

Answers, by case:
- [unknown] 401, error `wrong-credentials`.
- [locked] 429, error `locked`.
- [lock] 401, error `wrong-credentials`.
- [wrong] 401, error `wrong-credentials`.
- [signed-in] 200 with `{"login": "<login>"}`.

## Sign out

`POST /api/signout` with `{}` runs /operations/sign-out.

Answers, by case:
- [ended] 204.
