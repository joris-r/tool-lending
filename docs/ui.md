# UI

## General

- `visitor`: the visitor of this browser.
- `now`: the server's clock, as /api/general gives it.
- [display-language] Every page is in the **display language**, and
  its `html` element carries it in its `lang` attribute.
- [navigation] Moving between pages does not reload the frontend.
- [unknown-language] A language kept by the browser that is not a
  /users/model/language is read as no `language`.

## Page Home

At `/`.

### View

1. [title] Document title: the app name of /contents/home-page.
2. [header] Component Header.
3. [welcome] The welcome text; initially empty.

### Events

- [greet] On any of:
  - arrival
  - /ui/component-header/events/language-switch/chosen

  Does:
  - ./view/welcome empty
  - runs /operations/get-greeting with `language` from the
    **display language** of `visitor`

  Outcomes:
  - [result]
    - ./view/welcome shows its text
  - [no-answer]
    - ./view/welcome shows the unavailable message of
      /contents/home-page

## Page Sign-up

At `/signup`.

### View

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

### Events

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

## Page Sign-in

At `/signin`.

### View

1. [title] Document title: `Se connecter` in French, `Sign in` in
   English.
2. [header] Component Header.
3. [heading] Heading `Se connecter` in French, `Sign in` in English.
4. [form] Component Credentials form, given `label`: `Se connecter`
   in French, `Sign in` in English.
5. [message] Message; initially hidden; free while a run of
   ./events/form waits for its answer.
6. [other] Link `Créer un compte` in French, `Sign up` in English.

### Events

- [form] On submit from ./view/form:
  - runs /users/operations/sign-in

  Outcomes:
  - [unknown]
    - ./view/message shows that the login or the password is wrong
  - [locked]
    - ./view/message shows that there were too many failed attempts,
      to try again later
  - [lock]
    - ./view/message shows that the login or the password is wrong
  - [wrong]
    - ./view/message shows that the login or the password is wrong
  - [signed-in]
    - goes to Page Home
  - [no-answer]
    - ./view/message shows that signing in is not possible for now

- [other] On click on ./view/other:
  - goes to Page Sign-up

## Page My associations

At `/associations`.

### View

1. [title] Document title: `Mes associations` in French,
   `My associations` in English.
2. [header] Component Header.
3. [heading] Heading `Mes associations` in French, `My associations`
   in English.
4. [content] Content area; initially empty.
   1. [sign-in-needed] Text that signing in is needed to see one's
      associations.
   2. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   3. [list] The names of the associations, one per line, in their
      order, each a link.
   4. [none] Text that the account manages no association yet.
   5. [unavailable] Text that the associations cannot be shown for
      now.
   6. [name] Text field labelled `Nom de l'association` in French,
      `Association name` in English; initially empty.
   7. [create] Button `Créer l'association` in French,
      `Create association` in English.
   8. [message] Message; initially hidden; free while a run of
      ./events/create waits for its answer.

### Events

- [list] On any of:
  - arrival
  - /ui/component-header/events/sign-out/ended
  - /ui/component-header/events/sign-out/no-answer
  - ./events/create/created

  Does:
  - runs /operations/list-associations

  Outcomes:
  - [signed-out]
    - ./view/content shows ./view/sign-in-needed, then ./view/sign-in
  - [result]
    - ./view/content shows ./view/list when it holds an association,
      ./view/none otherwise, then ./view/name, ./view/create and
      ./view/message
  - [no-answer]
    - ./view/content shows ./view/unavailable

- [create] On any of:
  - click on ./view/create
  - enter on ./view/name

  Does:
  - runs /operations/create-association with `name` from ./view/name

  Outcomes:
  - [signed-out]
    - ./view/content shows ./view/sign-in-needed, then ./view/sign-in
  - [invalid-name]
    - ./view/message shows the rule of /model/association-name/form
  - [taken]
    - ./view/message shows that the name is taken
  - [created]
    - ./view/name empty
    - ./view/message hidden
  - [no-answer]
    - ./view/message shows that the association cannot be created for
      now

- [sign-in] On click on ./view/sign-in:
  - goes to Page Sign-in

- [open] On click on a name of ./view/list:
  - goes to Page Association of that association's slug

## Page Association

At `/associations/<slug>`.

### View

1. [title] Document title: the association's name of the last
   ./events/show/result; the app name of /contents/home-page before
   it.
2. [header] Component Header.
3. [heading] Heading: the association's name of the last
   ./events/show/result; empty before it.
4. [content] Content area; initially empty.
   1. [sign-in-needed] Text that signing in is needed to see the
      association.
   2. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   3. [not-found] Text that none of the account's associations is at
      this address.
   4. [members] The members, one per row, in their order, under the
      headings `Nom`, `Téléphone`, `Courriel` in French, `Name`,
      `Phone`, `Email` in English: name, phone and email, each empty
      when the member has none.
   5. [none] Text that the association has no member yet.
   6. [unavailable] Text that the association cannot be shown for
      now.
   7. [name] Text field labelled `Nom` in French, `Name` in English;
      initially empty.
   8. [phone] Text field labelled `Téléphone (facultatif)` in French,
      `Phone (optional)` in English; initially empty.
   9. [email] Text field labelled `Courriel (facultatif)` in French,
      `Email (optional)` in English; initially empty.
   10. [register] Button `Inscrire le membre` in French,
       `Register member` in English.
   11. [namesake] Text that a member of the association already has
       this name; initially hidden.
   12. [confirm] Button `Inscrire quand même` in French,
       `Register anyway` in English; initially hidden.
   13. [message] Message; initially hidden; free while a run of
       ./events/register or ./events/confirm waits for its answer.

### Events

- [show] On any of:
  - arrival
  - /ui/component-header/events/sign-out/ended
  - /ui/component-header/events/sign-out/no-answer
  - ./events/register/registered
  - ./events/confirm/registered

  Does:
  - runs /operations/show-association

  Outcomes:
  - [signed-out]
    - ./view/content shows ./view/sign-in-needed, then ./view/sign-in
  - [not-managed]
    - ./view/content shows ./view/not-found
  - [result]
    - ./view/content shows ./view/members when it holds a member,
      ./view/none otherwise, then ./view/name, ./view/phone,
      ./view/email, ./view/register, ./view/namesake, ./view/confirm
      and ./view/message
  - [no-answer]
    - ./view/content shows ./view/unavailable

- [register] On any of:
  - click on ./view/register
  - enter on ./view/name
  - enter on ./view/phone
  - enter on ./view/email

  Does:
  - runs /operations/register-member with `confirmed` from false

  Outcomes:
  - [signed-out]
    - ./view/content shows ./view/sign-in-needed, then ./view/sign-in
  - [not-managed]
    - ./view/content shows ./view/not-found
  - [invalid-name]
    - ./view/message shows the rule of /model/member-name/form
  - [invalid-phone]
    - ./view/message shows the rule of /model/phone/form
  - [invalid-email]
    - ./view/message shows the rule of /model/email/form
  - [namesake]
    - ./view/message hidden
    - ./view/namesake and ./view/confirm shown
  - [registered]
    - ./view/name, ./view/phone and ./view/email empty
    - ./view/namesake, ./view/confirm and ./view/message hidden
  - [no-answer]
    - ./view/message shows that the member cannot be registered for
      now

- [name-change] On change of ./view/name:
  - ./view/namesake and ./view/confirm hidden

- [confirm] On click on ./view/confirm:
  - runs /operations/register-member with `confirmed` from true

  Outcomes:
  - [signed-out]
    - ./view/content shows ./view/sign-in-needed, then ./view/sign-in
  - [not-managed]
    - ./view/content shows ./view/not-found
  - [invalid-name]
    - ./view/namesake and ./view/confirm hidden
    - ./view/message shows the rule of /model/member-name/form
  - [invalid-phone]
    - ./view/namesake and ./view/confirm hidden
    - ./view/message shows the rule of /model/phone/form
  - [invalid-email]
    - ./view/namesake and ./view/confirm hidden
    - ./view/message shows the rule of /model/email/form
  - [namesake]
    - ./view/message hidden
  - [registered]
    - ./view/name, ./view/phone and ./view/email empty
    - ./view/namesake, ./view/confirm and ./view/message hidden
  - [no-answer]
    - ./view/message shows that the member cannot be registered for
      now

- [sign-in] On click on ./view/sign-in:
  - goes to Page Sign-in

## Component Header

Kept across pages.

### View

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

### Events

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

## Component Credentials form

Given `label: string`, the text of its button.

### View

1. [login] Text field labelled `Identifiant` in French, `Login` in
   English; initially empty.
2. [password] Password field labelled `Mot de passe` in French,
   `Password` in English; initially empty.
3. [button] Button: `label`.

### Events

- [submit] On any of:
  - click on ./view/button
  - enter on ./view/login
  - enter on ./view/password

  Does:
  - raises submit with ./view/login, ./view/password
