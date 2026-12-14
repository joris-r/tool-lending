# UI

## General

- `visitor`: the visitor of this browser.
- `now`: the server's clock, as /api/general gives it.
- [display-language] Every page is in the **display language**, and
  its `html` element carries it in its `lang` attribute.
- [navigation] Moving between pages does not reload the frontend.
- [unknown-language] A language kept by the browser that is not a
  /model/language is read as no `language`.

## Page Home

At `/`.

1. [title] Document title: the app name of /contents/home-page.
2. [header] Component Header.
3. [welcome] The welcome text; initially empty.

Events:
- [arrive] Runs /operations/get-greeting with:
  - `language`: the **display language** of `visitor`.
- [language] After /ui/component-header/language-switch:chosen:
  [welcome] empty; runs /operations/get-greeting with:
  - `language`: the **display language** of `visitor`.
- [data:result] [welcome] shows its text.
- [data:no-answer] [welcome] shows the unavailable message of
  /contents/home-page.
- [language:result] [welcome] shows its text.
- [language:no-answer] [welcome] shows the unavailable message of
  /contents/home-page.

## Page Sign-up

At `/signup`.

1. [title] Document title: `Créer un compte` in French, `Sign up` in
   English.
2. [header] Component Header.
3. [heading] Heading `Créer un compte` in French, `Sign up` in
   English.
4. [form] Component Credentials form, given `label`: `Créer le
   compte` in French, `Create account` in English.
5. [message] Message; initially hidden; free while a run of
   [form:submit] waits for its answer.
6. [other] Link `Se connecter` in French, `Sign in` in English.

Events:
- [form:submit] Runs /operations/sign-up.
- [form:invalid-login] [message] shows the rule of /model/login/form.
- [form:invalid-password] [message] shows the rule of
  /model/password/length.
- [form:taken] [message] shows that the login is taken.
- [form:created] Goes to Page Home.
- [form:no-answer] [message] shows that the account cannot be
  created for now.
- [other:click] Goes to Page Sign-in.

## Page Sign-in

At `/signin`.

1. [title] Document title: `Se connecter` in French, `Sign in` in
   English.
2. [header] Component Header.
3. [heading] Heading `Se connecter` in French, `Sign in` in English.
4. [form] Component Credentials form, given `label`: `Se connecter`
   in French, `Sign in` in English.
5. [message] Message; initially hidden; free while a run of
   [form:submit] waits for its answer.
6. [other] Link `Créer un compte` in French, `Sign up` in English.

Events:
- [form:submit] Runs /operations/sign-in.
- [form:unknown] [message] shows that the login or the password is
  wrong.
- [form:locked] [message] shows that there were too many failed
  attempts, to try again later.
- [form:lock] [message] shows that the login or the password is
  wrong.
- [form:wrong] [message] shows that the login or the password is
  wrong.
- [form:signed-in] Goes to Page Home.
- [form:no-answer] [message] shows that signing in is not possible
  for now.
- [other:click] Goes to Page Sign-up.

## Component Header

Kept across pages.

1. [app-name] Link: the app name of /contents/home-page.
2. [account] Account area; initially empty.
   1. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   2. [sign-up] Link `Créer un compte` in French, `Sign up` in
      English.
   3. [login] The login of the last [data:signed-in] or
      [read:signed-in].
   4. [sign-out] Button `Se déconnecter` in French, `Sign out` in
      English.
3. [language-switch] Button for the language that is not the
   **display language**: `English` for `en`, `Français` for `fr`.

Events:
- [arrive] Runs /operations/get-account.
- [read] [account] empty; runs /operations/get-account after any of:
  - /ui/page-sign-up/form:created;
  - /ui/page-sign-in/form:signed-in;
  - [sign-out:ended];
  - [sign-out:no-answer].
- [data:signed-in] [account] shows [login], then [sign-out].
- [data:signed-out] [account] shows [sign-in], then [sign-up].
- [data:no-answer] [account] shows [sign-in], then [sign-up].
- [read:signed-in] [account] shows [login], then [sign-out].
- [read:signed-out] [account] shows [sign-in], then [sign-up].
- [read:no-answer] [account] shows [sign-in], then [sign-up].
- [app-name:click] Goes to Page Home.
- [sign-in:click] Goes to Page Sign-in.
- [sign-up:click] Goes to Page Sign-up.
- [sign-out:click] Runs /operations/sign-out.
- [sign-out:ended] The page stays open.
- [sign-out:no-answer] The page stays open.
- [language-switch:click] Runs /operations/choose-language with:
  - `language`: the language [language-switch] is for.
- [language-switch:chosen] The page shows in the **display
  language**, without reloading.

## Component Credentials form

Given `label: string`, the text of its button.

1. [login] Text field labelled `Identifiant` in French, `Login` in
   English; initially empty.
2. [password] Password field labelled `Mot de passe` in French,
   `Password` in English; initially empty.
3. [button] Button: `label`.

Events:
- [button:click] Raises submit with [login], [password].
- [login:enter] Raises submit with [login], [password].
- [password:enter] Raises submit with [login], [password].
