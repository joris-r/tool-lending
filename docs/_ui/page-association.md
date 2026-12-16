# Page Association

At `/associations/<slug>`.

## View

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

## Events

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
