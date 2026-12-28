# Tool lending: Page Sign-up

Route:
- `/signup`

View:
1. [title] Document title: `Créer un compte` in French, `Sign up` in
   English.
2. [header] Component Header.
3. [heading] Heading `Créer un compte` in French, `Sign up` in
   English.
4. [form] Component Credentials form, given `label`: `Créer le
   compte` in French, `Create account` in English; `busy`: whether a
   call of ./form-submit waits.
5. [message] Message; initially hidden; free while a call of
   ./form-submit waits for its answer.
6. [other] Link `Se connecter` in French, `Sign in` in English.

## form-submit

On:
- submit from ./form

Does:
- calls /api/sign-up

Invalid:
- [login]
  - ./message shows the rule of /users/model/login/form
- [password]
  - ./message shows the rule of /users/model/password/length

Outcomes:
- [taken]
  - ./message shows that the login is taken
- [created]
  - goes to Page Home

No answer:
- [no-answer]
  - ./message shows that no valid answer came, and that
    the account may have been created

## other-click

On:
- click on ./other

Does:
- goes to Page Sign-in
