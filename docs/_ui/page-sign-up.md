# Page Sign-up

At `/signup`.

## View

1. [title] Document title: `Créer un compte` in French, `Sign up` in
   English.
2. [header] Component Header.
3. [heading] Heading `Créer un compte` in French, `Sign up` in
   English.
4. [form] Component Credentials form, given `label`: `Créer le
   compte` in French, `Create account` in English.
5. [message] Message; initially hidden; free while a run of
   ./events/form waits for its answer.
6. [other] Link `Se connecter` in French, `Sign in` in English.

## Events

- [form] On submit from ./view/form:
  - runs /users/operations/sign-up

  Outcomes:
  - [invalid-login]
    - ./view/message shows the rule of /users/model/login/form
  - [invalid-password]
    - ./view/message shows the rule of /users/model/password/length
  - [taken]
    - ./view/message shows that the login is taken
  - [created]
    - goes to Page Home
  - [no-answer]
    - ./view/message shows that the account cannot be created for now

- [other] On click on ./view/other:
  - goes to Page Sign-in
