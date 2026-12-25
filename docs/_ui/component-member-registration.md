# Tool lending: Component Member registration

Given:
- `slug: string`, the slug of the association.

View:
1. [name] Text field labelled `Nom` in French, `Name` in English;
   initially empty.
2. [phone] Text field labelled `Téléphone (facultatif)` in French,
   `Phone (optional)` in English; initially empty.
3. [email] Text field labelled `Courriel (facultatif)` in French,
   `Email (optional)` in English; initially empty.
4. [register] Button `Inscrire le membre` in French,
   `Register member` in English; disabled while a run of
   ./register-click or /ui/dialog-namesake/confirm-click waits.
5. [message] Message; initially hidden; free while a run of
   ./register-click waits for its answer.
6. [namesake] Dialog Namesake, closed.

Statements:
- [waiting-enter] While ./register is disabled, enter on ./name, on
  ./phone or on ./email does nothing.

Events:
- [register-click] On any of:
  - click on ./register
  - enter on ./name
  - enter on ./phone
  - enter on ./email

  Does:
  - runs /operations/register-member with `confirmed` from false

  Outcomes:
  - [signed-out], [not-managed]
    - ./message hidden
  - [invalid-name]
    - ./message shows the rule of /model/member-name/form
  - [invalid-phone]
    - ./message shows the rule of /model/phone/form
  - [invalid-email]
    - ./message shows the rule of /model/email/form
  - [namesake]
    - ./message hidden
    - opens ./namesake with `slug`, and the `name`, `phone` and
      `email` this run sent
  - [registered]
    - ./name, ./phone and ./email empty
    - ./message hidden

  No answer:
  - [no-answer]
    - ./message shows that the member cannot be registered for
      now

- [confirmed] On /ui/dialog-namesake/confirm-click/registered:
  - ./name, ./phone and ./email empty
