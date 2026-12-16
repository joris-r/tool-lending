# API

## General

The frontend runs in the visitor's browser and calls the API on the
server: JSON in answer.

- `visitor`: the visitor of the request's browser.
- `now`: the server's clock when the request arrives.
- [framing] Every answer forbids browsers to show it inside a frame.
- [nosniff] Every answer forbids browsers to read it as another type
  than the one it declares.
- [json] A `POST` request to the API whose body is not declared as
  JSON (`Content-Type: application/json`): refused, 415; no operation
  runs.
- [malformed] Any other request to the API with an input missing or
  not of its type: refused, 422; no operation runs.
- [refused] An answer naming an error reads `{"error": "<error>"}`.
- [session-cookie] The browser keeps its session in a cookie, set and
  cleared with `HttpOnly`, `Secure` and `SameSite=Strict`.

## Get greeting

`GET /api/greeting?language=<language>` runs /operations/get-greeting.

- [result] 200 with `{"text": "<text>"}`.

## Get account

`GET /api/account` runs /users/operations/get-account.

- [signed-in] 200 with `{"login": "<login>"}`.
- [signed-out] 200 with `{"login": null}`.

## Sign up

`POST /api/signup` with `{"login": "alice", "password": "correct
horse"}` runs /users/operations/sign-up.

- [taken] 409, error `login-taken`.
- [created] 201 with `{"login": "<login>"}`.

## Sign in

`POST /api/signin` with `{"login": "alice", "password": "correct
horse"}` runs /users/operations/sign-in.

- [unknown] 401, error `wrong-credentials`.
- [locked] 429, error `locked`.
- [lock] 401, error `wrong-credentials`.
- [wrong] 401, error `wrong-credentials`.
- [signed-in] 200 with `{"login": "<login>"}`.

## Sign out

`POST /api/signout` with `{}` runs /users/operations/sign-out.

- [ended] 204.

## List associations

`GET /api/associations` runs /operations/list-associations.

- [signed-out] 401, error `signed-out`.
- [result] 200 with
  `{"associations": [{"name": "<name>", "slug": "<slug>"}]}`, one
  object per association, in its order.

## Create association

`POST /api/associations` with `{"name": "Outils partagés"}` runs
/operations/create-association.

- [signed-out] 401, error `signed-out`.
- [invalid-name] 422, error `invalid-name`.
- [taken] 409, error `name-taken`.
- [created] 201 with `{"name": "<name>", "slug": "<slug>"}`, of
  `association`.

## Show association

`GET /api/associations/<slug>` runs /operations/show-association.

- [signed-out] 401, error `signed-out`.
- [not-managed] 404, error `not-found`.
- [result] 200 with `{"name": "<name>", "slug": "<slug>", "members":
  [{"name": "<name>", "phone": "<phone>", "email": "<email>"}]}`, the
  name and slug of `association`, and one object per member, in its
  order; `null` for a phone or an email it has none of.

## Register member

`POST /api/associations/<slug>/members` with `{"name": "Marie
Tremblay", "phone": "514 555-0123", "email": "", "confirmed": false}`
runs /operations/register-member.

- [signed-out] 401, error `signed-out`.
- [not-managed] 404, error `not-found`.
- [invalid-name] 422, error `invalid-name`.
- [invalid-phone] 422, error `invalid-phone`.
- [invalid-email] 422, error `invalid-email`.
- [namesake] 409, error `namesake`.
- [registered] 201 with `{"name": "<name>", "phone": "<phone>",
  "email": "<email>"}`, of `member`; `null` for a phone or an email it
  has none of.
