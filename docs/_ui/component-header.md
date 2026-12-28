# Tool lending: Component Header

View:
1. [app-name] Link `Prêt d'outils` in French, `Tool Lending` in English.
2. [account] Account area, across pages; initially empty.
   1. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   2. [sign-up] Link `Créer un compte` in French, `Sign up` in
      English.
   3. [associations] Link `Mes associations` in French,
      `My associations` in English.
   4. [login] The login of the last ./show/signed-in, across pages.
   5. [sign-out] Button `Se déconnecter` in French, `Sign out` in
      English.
3. [language-switch] Button for the language that is not
   `display.language`: `English` for `en`, `Français` for
   `fr`.

## show

On:
- start
- /api/sign-up: created
- /api/sign-in: signed-in
- /api/sign-out: any answer or none
- /api/list-associations: signed-out
- /api/create-association: signed-out
- /api/show-association: signed-out

Does:
- ./account empty
- calls /api/get-account

Outcomes:
- [signed-in]
  - ./account shows only ./associations, ./login, ./sign-out
- [no-login]
  - ./account shows only ./sign-in, ./sign-up

No answer:
- [no-answer]
  - ./account shows only ./sign-in, ./sign-up

## app-name-click

On:
- click on ./app-name

Does:
- goes to Page Home

## sign-in-click

On:
- click on ./sign-in

Does:
- goes to Page Sign-in

## sign-up-click

On:
- click on ./sign-up

Does:
- goes to Page Sign-up

## associations-click

On:
- click on ./associations

Does:
- goes to Page My associations

## sign-out-click

On:
- click on ./sign-out

Does:
- calls /api/sign-out

Outcomes:
- [ended]
  - the page stays open

No answer:
- [no-answer]
  - the page stays open

## language-switch-click

On:
- click on ./language-switch

Does:
- runs /users/operations/choose-language with `language` from the
  language ./language-switch is for

Outcomes:
- [chosen]
  - the page shows in `display.language`, without reloading

## keep-language

On:
- ./language-switch-click/chosen

Does:
- calls /users/api/keep-language with `language` from the run it
  follows

Outcomes:
- [kept]
  - the page stays open

No answer:
- [no-answer]
  - the page stays open
