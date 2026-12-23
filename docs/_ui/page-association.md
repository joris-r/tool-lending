# Tool lending: Page Association

Route:
- `/associations/<slug>`

View:
1. [title] Document title: the association's name of the last
   ./show/result; the app name of /contents/home-page before it.
2. [header] Component Header.
3. [heading] Heading: the association's name of the last
   ./show/result; empty before it.
4. [content] Content area; initially empty.
   1. [sign-in-needed] Text that signing in is needed to see the
      association.
   2. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   3. [not-found] Text that none of the account's associations is at
      this address.
   4. [members] The members, one per row, in their order, under the
      headings `Nom`, `Téléphone`, `Courriel` in French, `Name`,
      `Phone`, `Email` in English: name, phone and email, each empty
      when the member has none, then ./remove.
      1. [remove] Button `Retirer` in French, `Remove` in English.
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
       `Register member` in English; disabled while a run of
       ./register-click or ./confirm-click waits.
   11. [namesake] Text that a member of the association already has
       this name; initially hidden.
   12. [confirm] Button `Inscrire quand même` in French,
       `Register anyway` in English; initially hidden; disabled while
       a run of ./register-click or ./confirm-click waits.
   13. [message] Message; initially hidden; free while a run of
       ./register-click or ./confirm-click waits for its answer.
5. [removal] Dialog Member removal, closed.

Statements:
- [waiting-enter] While ./register is disabled, enter on ./name, on
  ./phone or on ./email does nothing.

Events:
- [show] On any of:
  - arrival
  - /ui/component-header/sign-out-click/ended
  - /ui/component-header/sign-out-click/no-answer
  - ./register-click/registered
  - ./confirm-click/registered
  - /ui/dialog-member-removal/remove-click/signed-out
  - /ui/dialog-member-removal/remove-click/not-managed
  - /ui/dialog-member-removal/remove-click/unknown-member
  - /ui/dialog-member-removal/remove-click/removed
  - /ui/dialog-member-removal/remove-click/no-answer

  Does:
  - runs /operations/show-association

  Outcomes:
  - [signed-out]
    - ./content shows ./sign-in-needed, then ./sign-in
  - [not-managed]
    - ./content shows ./not-found
  - [result]
    - ./content shows ./members when it holds a member, ./none
      otherwise, then ./name, ./phone, ./email, ./register,
      ./namesake, ./confirm and ./message

  No answer:
  - [no-answer]
    - ./content shows ./unavailable

- [register-click] On any of:
  - click on ./register
  - enter on ./name
  - enter on ./phone
  - enter on ./email

  Does:
  - runs /operations/register-member with `confirmed` from false

  Outcomes:
  - [signed-out]
    - ./content shows ./sign-in-needed, then ./sign-in
  - [not-managed]
    - ./content shows ./not-found
  - [invalid-name]
    - ./message shows the rule of /model/member-name/form
  - [invalid-phone]
    - ./message shows the rule of /model/phone/form
  - [invalid-email]
    - ./message shows the rule of /model/email/form
  - [namesake]
    - ./message hidden
    - ./namesake and ./confirm shown
  - [registered]
    - ./name, ./phone and ./email empty
    - ./namesake, ./confirm and ./message hidden

  No answer:
  - [no-answer]
    - ./message shows that the member cannot be registered for
      now

- [name-change] On change of ./name:
  - ./namesake and ./confirm hidden

- [confirm-click] On click on ./confirm:
  - runs /operations/register-member with `confirmed` from true

  Outcomes:
  - [signed-out]
    - ./content shows ./sign-in-needed, then ./sign-in
  - [not-managed]
    - ./content shows ./not-found
  - [invalid-name]
    - ./namesake and ./confirm hidden
    - ./message shows the rule of /model/member-name/form
  - [invalid-phone]
    - ./namesake and ./confirm hidden
    - ./message shows the rule of /model/phone/form
  - [invalid-email]
    - ./namesake and ./confirm hidden
    - ./message shows the rule of /model/email/form
  - [!namesake]
    - nothing: `confirmed` is true
  - [registered]
    - ./name, ./phone and ./email empty
    - ./namesake, ./confirm and ./message hidden

  No answer:
  - [no-answer]
    - ./message shows that the member cannot be registered for
      now

- [remove-click] On click on ./remove:
  - opens ./removal with `slug` from the route, `member` from the
    member of its row

- [sign-in-click] On click on ./sign-in:
  - goes to Page Sign-in
