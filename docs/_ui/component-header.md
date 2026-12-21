# Tool lending: Component Header

View:
1. [app-name] Link: the app name of /contents/home-page.
2. [account] Account area: what the last ./show shows in it, across
   pages.
   1. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   2. [sign-up] Link `Créer un compte` in French, `Sign up` in
      English.
   3. [associations] Link `Mes associations` in French,
      `My associations` in English.
   4. [login] The login of the last ./show/signed-in, across pages.
   5. [sign-out] Button `Se déconnecter` in French, `Sign out` in
      English.
3. [language-switch] Button for the language that is not
   `display-language(visitor)`: `English` for `en`, `Français` for
   `fr`.

Events:
- [show] On any of:
  - start
  - /ui/page-sign-up/form-submit/created
  - /ui/page-sign-in/form-submit/signed-in
  - ./sign-out-click/ended
  - ./sign-out-click/no-answer
  - /ui/page-my-associations/show/signed-out
  - /ui/page-my-associations/create-click/signed-out
  - /ui/page-association/show/signed-out
  - /ui/page-association/register-click/signed-out
  - /ui/page-association/confirm-click/signed-out

  Does:
  - ./account empty
  - runs /users/operations/get-account

  Outcomes:
  - [signed-in]
    - ./account shows ./associations, ./login, then ./sign-out
  - [signed-out]
    - ./account shows ./sign-in, then ./sign-up

  No answer:
  - [no-answer]
    - ./account shows ./sign-in, then ./sign-up

- [app-name-click] On click on ./app-name:
  - goes to Page Home

- [sign-in-click] On click on ./sign-in:
  - goes to Page Sign-in

- [sign-up-click] On click on ./sign-up:
  - goes to Page Sign-up

- [associations-click] On click on ./associations:
  - goes to Page My associations

- [sign-out-click] On click on ./sign-out:
  - runs /users/operations/sign-out

  Outcomes:
  - [ended]
    - the page stays open

  No answer:
  - [no-answer]
    - the page stays open

- [language-switch-click] On click on ./language-switch:
  - runs /users/operations/choose-language with `language` from the
    language ./language-switch is for

  Outcomes:
  - [chosen]
    - the page shows in `display-language(visitor)`, without reloading
