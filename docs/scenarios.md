# Tool lending: scenarios

## Switching language

Start:
- A browser that never used the app.

Steps:
1. The visitor opens `/`.
2. The Home page shows `Prêt d'outils` and the welcome text, in
   French, with a button `English`.
3. They click `English`.
4. The Home page shows `Tool Lending` and the welcome text, in English,
   with a button `Français`.
5. They reload the page: it is still in English.

## Signing up and in

Start:
- No account is stored.
- Two browsers that never used the app.

Steps:
1. In the first browser, the visitor opens `/`: the Header shows
   `Se connecter` and `Créer un compte`.
2. They click `Créer un compte`, type `Alice` as login and
   `correct horse` as password, and click `Créer le compte`.
3. The Home page shows, in its Header, `alice` and `Se déconnecter`.
4. In the second browser, they open `/signin`, type `alice` and
   `correct horse`, and click `Se connecter`.
5. The Home page shows `alice` in its Header.
6. They click `Se déconnecter`: the Header shows `Se connecter`.
7. They reload the page: the Header still shows `Se connecter`.
8. In the first browser, they reload the page: the Header still shows
   `alice`.

## Taken login

Start:
- An account `alice` is stored.
- A browser that never used the app.

Steps:
1. The visitor opens `/signup`, types `ALICE` and `another password`,
   and clicks `Créer le compte`.
2. The Sign-up page stays open, with a message that the login is
   taken; the Header shows `Se connecter`.

## Creating an association

Start:
- An account `alice` is stored, signed in in the visitor's browser,
  which keeps no language.
- No association is stored.

Steps:
1. The visitor opens `/`, and clicks `Mes associations` in the Header.
2. The My associations page shows that alice manages no association
   yet.
3. They type `Outils partagés` and click `Créer l'association`.
4. The page lists `Outils partagés`, and the name field is empty.
5. They type `OUTILS PARTAGÉS` and click `Créer l'association`.
6. A message shows that the name is taken; the page still lists only
   `Outils partagés`.
7. They click `Se déconnecter`: the page shows that signing in is
   needed, in place of the list.

## Registering members

Start:
- An account `alice` is stored, signed in in the visitor's browser,
  which keeps no language.
- An association `Outils partagés` is stored, with slug
  `outils-partages`, managed by alice, with no member.

Steps:
1. The visitor opens `/associations`, and clicks `Outils partagés`.
2. The Association page, at `/associations/outils-partages`, shows
   `Outils partagés` and that it has no member yet.
3. They type `Marie Tremblay` as name and `514 555-0123` as phone, and
   click `Inscrire le membre`.
4. The page lists `Marie Tremblay` with `514 555-0123`, and the fields
   are empty.
5. They type `marie tremblay` as name and click `Inscrire le membre`.
6. A dialog shows that a member already has this name; the page still
   lists one member.
7. They click `Inscrire quand même` in the dialog.
8. The dialog closes, and the page lists two members, `Marie Tremblay`
   and `marie tremblay`, in either order.

## Removing a member

Start:
- An account `alice` is stored, signed in in the visitor's browser,
  which keeps no language.
- An association `Outils partagés` is stored, with slug
  `outils-partages`, managed by alice, with two members,
  `Jean Gagnon` and `Marie Tremblay`.

Steps:
1. The visitor opens `/associations/outils-partages`: the page lists
   `Jean Gagnon` and `Marie Tremblay`.
2. They click `Retirer` on the row of `Jean Gagnon`.
3. A dialog asks whether to remove `Jean Gagnon` from the
   association.
4. They click `Annuler`: the dialog closes, and the page still lists
   both members.
5. They click `Retirer` on the row of `Jean Gagnon`, then `Retirer`
   in the dialog.
6. The dialog closes, and the page lists only `Marie Tremblay`.
7. They reload the page: it still lists only `Marie Tremblay`.

## Password guessing

Plays:
- /security/the-http-interface/password-guessing

Start:
- An account `alice` is stored, with the password `correct horse` and
  no failed sign-in.
- An anonymous client.

Steps:
1. An anonymous client sends `POST /api/signin` with login `alice` and
   a wrong password, ten times: each is refused, 401.
2. It sends `POST /api/signin` with login `alice` and
   `correct horse`: refused, 429.
