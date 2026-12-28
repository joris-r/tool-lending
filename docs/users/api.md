# Users: api

Part:
- /common/technical/browser

Format:
- A call without `Call:` is answered by the name of its case and its
  result; its route and its format are left free.

## Keep token

Trigger:
- [given] On an answer of the backend that sets the session cookie.

Runs:
- /users/operations/keep-token

With:
- `token`: the value of the cookie.

Answers:
- [kept] Nothing.

## Forget token

Trigger:
- [cleared] On an answer of the backend that clears the session cookie,
  or 30 days after the last one that set it.

Runs:
- /users/operations/forget-token

Answers:
- [forgotten] Nothing.

## Keep language

Runs:
- /users/operations/keep-language
