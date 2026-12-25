# Tool lending: Dialog Namesake

Given:
- `slug: string`, the slug of the association.
- `name: string`, the name of the member to register.
- `phone: string`, their phone, empty for none.
- `email: string`, their email, empty for none.

View:
1. [question] Text that a member of the association already has the
   name `name`, asking whether to register this one anyway.
2. [message] Message; initially hidden; free while a run of
   ./confirm-click waits for its answer.
3. [cancel] Button `Annuler` in French, `Cancel` in English; disabled
   while a run of ./confirm-click waits.
4. [confirm] Button `Inscrire quand même` in French,
   `Register anyway` in English; disabled while a run of
   ./confirm-click waits.

Events:
- [confirm-click] On click on ./confirm:
  - runs /operations/register-member with `confirmed` from true

  Outcomes:
  - [signed-out], [not-managed], [registered]
    - closes the dialog
  - [!invalid-name], [!invalid-phone], [!invalid-email]
    - nothing: the dialog opens only with values found valid
  - [!namesake]
    - nothing: `confirmed` is true

  No answer:
  - [no-answer]
    - ./message shows that the member cannot be registered for
      now

- [cancel-click] On click on ./cancel:
  - closes the dialog
