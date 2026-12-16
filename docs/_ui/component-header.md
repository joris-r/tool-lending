# Component Header

Kept across pages.

## View

1. [app-name] Link: the app name of /contents/home-page.
2. [account] Account area; initially empty.
   1. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   2. [sign-up] Link `Créer un compte` in French, `Sign up` in
      English.
   3. [associations] Link `Mes associations` in French,
      `My associations` in English.
   4. [login] The login of the last ./events/account/signed-in.
   5. [sign-out] Button `Se déconnecter` in French, `Sign out` in
      English.
3. [language-switch] Button for the language that is not the
   **display language**: `English` for `en`, `Français` for `fr`.

## Events

- [account] On any of:
  - arrival
  - /ui/page-sign-up/events/form/created
  - /ui/page-sign-in/events/form/signed-in
  - ./events/sign-out/ended
  - ./events/sign-out/no-answer
  - /ui/page-my-associations/events/list/signed-out
  - /ui/page-my-associations/events/create/signed-out
  - /ui/page-association/events/show/signed-out
  - /ui/page-association/events/register/signed-out
  - /ui/page-association/events/confirm/signed-out

  Does:
  - ./view/account empty
  - runs /users/operations/get-account

  Outcomes:
  - [signed-in]
    - ./view/account shows ./view/associations, ./view/login, then
      ./view/sign-out
  - [signed-out]
    - ./view/account shows ./view/sign-in, then ./view/sign-up
  - [no-answer]
    - ./view/account shows ./view/sign-in, then ./view/sign-up

- [app-name] On click on ./view/app-name:
  - goes to Page Home

- [sign-in] On click on ./view/sign-in:
  - goes to Page Sign-in

- [sign-up] On click on ./view/sign-up:
  - goes to Page Sign-up

- [associations] On click on ./view/associations:
  - goes to Page My associations

- [sign-out] On click on ./view/sign-out:
  - runs /users/operations/sign-out

  Outcomes:
  - [ended]
    - the page stays open
  - [no-answer]
    - the page stays open

- [language-switch] On click on ./view/language-switch:
  - runs /users/operations/choose-language with `language` from the
    language ./view/language-switch is for

  Outcomes:
  - [chosen]
    - the page shows in the **display language**, without reloading
