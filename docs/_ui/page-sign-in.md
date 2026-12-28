# Tool lending: Page Sign-in

Route:
- `/signin`

View:
1. [title] Document title: `Se connecter` in French, `Sign in` in
   English.
2. [header] Component Header.
3. [heading] Heading `Se connecter` in French, `Sign in` in English.
4. [form] Component Credentials form, given `label`: `Se connecter`
   in French, `Sign in` in English; `busy`: whether a call of
   ./form-submit waits.
5. [message] Message; initially hidden; free while a call of
   ./form-submit waits for its answer.
6. [other] Link `Créer un compte` in French, `Sign up` in English.

## form-submit

On:
- submit from ./form

Does:
- calls /api/sign-in

Outcomes:
- [unknown], [lock], [wrong]
  - ./message shows that the login or the password is wrong
- [locked]
  - ./message shows that there were too many failed attempts,
    to try again later
- [signed-in]
  - goes to Page Home

No answer:
- [no-answer]
  - ./message shows that no valid answer came, and that
    the sign-in may have succeeded

## other-click

On:
- click on ./other

Does:
- goes to Page Sign-up
