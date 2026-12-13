# UI

## General

- [display-language] Every page is in the **display language**, and
  its `html` element carries it in its `lang` attribute.
- [frontend] `GET /`, `GET /signup` and `GET /signin` answer 200 with
  the frontend, as HTML.
- [navigation] Moving between pages does not reload the frontend.
- [unknown-language] A language kept by the browser that is not a
  /model/language is read as no `language`.

## Header

At the top of every page.

Shows, left to right:
- [app-name] the app name of /contents/home-page, a link to the Home
  page;
- the account area, from /operations/get-account run when the
  frontend loads and after each sign-up, sign-in and sign-out; by
  state:
  - [loading] waiting for the answer: nothing in its place;
  - [signed-out] answered with no login, any other answer, or a
    network failure: a link `Se connecter` in French, `Sign in` in
    English, then a link `Créer un compte` in French, `Sign up` in
    English;
  - [signed-in] answered with a login: that login, then a button
    `Se déconnecter` in French, `Sign out` in English;
- [language-switch] the language switch: a button reading `English`
  when the **display language** is `fr`, `Français` when it is `en`.

Actions:
- [sign-in] `Se connecter` clicked: opens the Sign-in page.
- [sign-up] `Créer un compte` clicked: opens the Sign-up page.
- [sign-out] `Se déconnecter` clicked: runs /operations/sign-out; the
  page stays open.
- [switch] The language switch clicked: runs
  /operations/choose-language with the other language; the page then
  shows in it, without reloading.

## Home page

At `/`.

Shows:
- [title] as its document title, the app name of /contents/home-page;

then, top to bottom:
- [header] the Header;
- the welcome text, from /operations/get-greeting run with the
  **display language** when the page opens and when the
  **display language** changes; by state:
  - [loading] waiting for the answer: nothing in its place;
  - [welcome] answered 200: its text;
  - [unavailable] any other answer, a network failure, or no answer
    within a delay left free: the unavailable message of
    /contents/home-page.

## Sign-up page

At `/signup`.

Shows:
- [title] as its document title, `Créer un compte` in French,
  `Sign up` in English;

then, top to bottom:
- [header] the Header;
- [heading] `Créer un compte` in French, `Sign up` in English;
- [form] the Credentials form, its button reading `Créer le compte`
  in French, `Create account` in English;
- the message, by state:
  - [none] page opened: nothing;
  - [invalid-login] submitted with a login that is not a
    /model/login: a message giving the rule of /model/login/form;
  - [invalid-password] submitted with a valid login and a password
    that is not a /model/password: a message giving the rule of
    /model/password/length;
  - [taken] answered with error `login-taken`: a message that the
    login is taken;
  - [failed] any other refusal, or a network failure: a message that
    the account cannot be created for now;
  - while a submission waits for its answer: left free;
- [other] a link `Se connecter` in French, `Sign in` in English.

Actions:
- [submit] The form submitted with a valid login and password: runs
  /operations/sign-up with them; once it answers 201, the Home page
  opens.
- [sign-in] `Se connecter` clicked: opens the Sign-in page.

## Sign-in page

At `/signin`.

Shows:
- [title] as its document title, `Se connecter` in French, `Sign in`
  in English;

then, top to bottom:
- [header] the Header;
- [heading] `Se connecter` in French, `Sign in` in English;
- [form] the Credentials form, its button reading `Se connecter` in
  French, `Sign in` in English;
- the message, by state:
  - [none] page opened: nothing;
  - [wrong] answered with error `wrong-credentials`: a message that
    the login or the password is wrong;
  - [locked] answered with error `locked`: a message that there were
    too many failed attempts, to try again later;
  - [failed] any other refusal, or a network failure: a message that
    signing in is not possible for now;
  - while a submission waits for its answer: left free;
- [other] a link `Créer un compte` in French, `Sign up` in English.

Actions:
- [submit] The form submitted: runs /operations/sign-in with the
  login and the password; once it answers 200, the Home page opens.
- [sign-up] `Créer un compte` clicked: opens the Sign-up page.

## Choose language

/operations/choose-language runs in the browser, without a request,
with `visitor` the visitor of that browser.

## Credentials form

Shows, top to bottom:
- [login] a text field labelled `Identifiant` in French, `Login` in
  English, empty when the page opens;
- [password] a password field, labelled
  `Mot de passe` in French, `Password` in English, empty when the
  page opens;
- [button] the button its page names.

Actions:
- [submit] The button clicked, or Enter in a field: submits the form
  to its page, with the two fields' texts.
