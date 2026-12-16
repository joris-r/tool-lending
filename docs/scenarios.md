# Scenarios

## Switching language

A browser that never used the app.

- The visitor opens `/`.
- The Home page shows `Prêt d'outils` and the welcome text, in
  French, with a button `English`.
- They click `English`.
- The Home page shows `Tool Lending` and the welcome text, in English,
  with a button `Français`.
- They reload the page: it is still in English.

## Signing up and in

No account is stored; two browsers that never used the app.

- In the first browser, the visitor opens `/`: the Header shows
  `Se connecter` and `Créer un compte`.
- They click `Créer un compte`, type `Alice` as login and
  `correct horse` as password, and click `Créer le compte`.
- The Home page shows, in its Header, `alice` and `Se déconnecter`.
- In the second browser, they open `/signin`, type `alice` and
  `correct horse`, and click `Se connecter`.
- The Home page shows `alice` in its Header.
- They click `Se déconnecter`: the Header shows `Se connecter`.
- They reload the page: the Header still shows `Se connecter`.
- In the first browser, they reload the page: the Header still shows
  `alice`.

## Taken login

An account `alice` is stored.

- The visitor opens `/signup`, types `ALICE` and `another password`,
  and clicks `Créer le compte`.
- The Sign-up page stays open, with a message that the login is
  taken; the Header shows `Se connecter`.

## Creating an association

An account `alice` is stored, signed in in the visitor's browser; no
association is stored.

- The visitor opens `/`, and clicks `Mes associations` in the Header.
- The My associations page shows that alice manages no association
  yet.
- They type `Outils partagés` and click `Créer l'association`.
- The page lists `Outils partagés`, and the name field is empty.
- They type `OUTILS PARTAGÉS` and click `Créer l'association`.
- A message shows that the name is taken; the page still lists only
  `Outils partagés`.
- They click `Se déconnecter`: the page shows that signing in is
  needed, in place of the list.

## Registering members

An account `alice` is stored, signed in in the visitor's browser; an
association `Outils partagés` is stored, with slug `outils-partages`,
managed by alice, with no member.

- The visitor opens `/associations`, and clicks `Outils partagés`.
- The Association page, at `/associations/outils-partages`, shows
  `Outils partagés` and that it has no member yet.
- They type `Marie Tremblay` as name and `514 555-0123` as phone, and
  click `Inscrire le membre`.
- The page lists `Marie Tremblay` with `514 555-0123`, and the fields
  are empty.
- They type `marie tremblay` as name and click `Inscrire le membre`.
- A text shows that a member already has this name, with a button
  `Inscrire quand même`; the page still lists one member.
- They click `Inscrire quand même`.
- The page lists two members, `Marie Tremblay` and `marie tremblay`,
  in either order.

## Password guessing

Plays /security/threats/the-http-interface/password-guessing. An
account `alice` is stored, with the password `correct horse`.

- An anonymous client sends `POST /api/signin` with login `alice` and
  a wrong password, ten times: each is refused, 401.
- It sends `POST /api/signin` with login `alice` and
  `correct horse`: refused, 429.
