# Page Sign-in

At `/signin`.

## View

1. [title] Document title: `Se connecter` in French, `Sign in` in
   English.
2. [header] Component Header.
3. [heading] Heading `Se connecter` in French, `Sign in` in English.
4. [form] Component Credentials form, given `label`: `Se connecter`
   in French, `Sign in` in English.
5. [message] Message; initially hidden; free while a run of
   ./events/form waits for its answer.
6. [other] Link `Créer un compte` in French, `Sign up` in English.

## Events

- [form] On submit from ./view/form:
  - runs /users/operations/sign-in

  Outcomes:
  - [unknown]
    - ./view/message shows that the login or the password is wrong
  - [locked]
    - ./view/message shows that there were too many failed attempts,
      to try again later
  - [lock]
    - ./view/message shows that the login or the password is wrong
  - [wrong]
    - ./view/message shows that the login or the password is wrong
  - [signed-in]
    - goes to Page Home
  - [no-answer]
    - ./view/message shows that signing in is not possible for now

- [other] On click on ./view/other:
  - goes to Page Sign-up
