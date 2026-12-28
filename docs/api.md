# Tool lending: api

Part:
- /common/technical/backend

Default inputs:
- `session`: the one whose `token` is in the session cookie of the
  request; none otherwise.
- `now`: the server's clock when the request arrives.

Format:
- [framing] Every answer forbids browsers to show it inside a frame.
- [nosniff] Every answer forbids browsers to read it as another type
  than the one it declares.
- [refused] An answer naming an error reads `{"error": "<error>"}`.
- [session-cookie] An answer whose result has a `token` sets the session
  cookie to it, for 30 days, and its body does not hold it; that of
  /api/sign-out/ended clears the cookie. Both with `HttpOnly`, `Secure`
  and `SameSite=Strict`.

Invalid:
1. [json] When the body of a `POST` request to the API is not declared
   as JSON (`Content-Type: application/json`): 415.
2. [malformed] When an input of a request to the API is missing or not
   of its type: 422.

Default answers:
- [signed-out] 401, error `signed-out`.

## Get account

Call:
- `GET /api/account`

Runs:
- /users/operations/get-account

Answers:
- [signed-in] 200 with `{"login": "<login>"}`.
- [no-login] 200 with `{"login": null}`.

## Sign up

Call:
- `POST /api/signup` with `{"login": "alice", "password": "correct
  horse"}`

Runs:
- /users/operations/sign-up

Answers:
- [taken] 409, error `login-taken`.
- [created] 201 with `{"login": "<login>"}`.

## Sign in

Call:
- `POST /api/signin` with `{"login": "alice", "password": "correct
  horse"}`

Runs:
- /users/operations/sign-in

Answers:
- [unknown] 401, error `wrong-credentials`.
- [locked] 429, error `locked`.
- [lock] 401, error `wrong-credentials`.
- [wrong] 401, error `wrong-credentials`.
- [signed-in] 200 with `{"login": "<login>"}`.

## Sign out

Call:
- `POST /api/signout` with `{}`

Runs:
- /users/operations/sign-out

Answers:
- [ended] 204.

## List associations

Call:
- `GET /api/associations`

Runs:
- /operations/list-associations

Answers:
- [result] 200 with
  `{"associations": [{"name": "<name>", "slug": "<slug>"}]}`, one
  object per association, in its order.

## Create association

Call:
- `POST /api/associations` with `{"name": "Outils partagés"}`

Runs:
- /operations/create-association

Answers:
- [invalid-name] 422, error `invalid-name`.
- [taken] 409, error `name-taken`.
- [created] 201 with `{"name": "<name>", "slug": "<slug>"}`, of
  `association`.

## Show association

Call:
- `GET /api/associations/<slug>`

Runs:
- /operations/show-association

Answers:
- [not-managed] 404, error `not-found`.
- [result] 200 with `{"name": "<name>", "slug": "<slug>", "members":
  [{"id": <id>, "name": "<name>", "phone": "<phone>", "email":
  "<email>"}]}`, the
  name and slug of `association`, and one object per member, in its
  order; `null` for a phone or an email it has none of.

## Register member

Call:
- `POST /api/associations/<slug>/members` with `{"name": "Marie
  Tremblay", "phone": "514 555-0123", "email": "", "confirmed": false}`

Runs:
- /operations/register-member

Answers:
- [not-managed] 404, error `not-found`.
- [invalid-name] 422, error `invalid-name`.
- [invalid-phone] 422, error `invalid-phone`.
- [invalid-email] 422, error `invalid-email`.
- [namesake] 409, error `namesake`.
- [registered] 201 with `{"id": <id>, "name": "<name>", "phone":
  "<phone>", "email": "<email>"}`, of `member`; `null` for a phone or an email it
  has none of.

## Remove member

Call:
- `DELETE /api/associations/<slug>/members/<id>`

Runs:
- /operations/remove-member

Answers:
- [not-managed] 404, error `not-found`.
- [unknown-member] 404, error `unknown-member`.
- [removed] 204.
