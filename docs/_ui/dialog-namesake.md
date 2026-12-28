# Tool lending: Dialog Namesake

Given:
- `slug: string`, the slug of the association.
- `name: string`, the name of the member to register.
- `phone: string`, their phone, empty for none.
- `email: string`, their email, empty for none.

View:
1. [question] Text that a member of the association already has the
   name `name`, asking whether to register this one anyway.
2. [message] Message; initially hidden; free while a call of
   ./confirm-click waits for its answer.
3. [cancel] Button `Annuler` in French, `Cancel` in English; disabled
   while a call of ./confirm-click waits.
4. [confirm] Button `Inscrire quand même` in French,
   `Register anyway` in English; disabled while a call of
   ./confirm-click waits.

## confirm-click

On:
- click on ./confirm

Does:
- calls /api/register-member with `confirmed` from true

Outcomes:
- [signed-out], [not-managed], [registered]
  - closes
- [!invalid-name], [!invalid-phone], [!invalid-email]
  - nothing: the dialog opens only with values found valid
- [!namesake]
  - nothing: `confirmed` is true

No answer:
- [no-answer]
  - ./message shows that no valid answer came, and that
    the member may have been registered

## cancel-click

On:
- click on ./cancel

Does:
- closes
