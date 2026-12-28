# Tool lending: Dialog Member removal

Given:
- `slug: string`, the slug of the association.
- `id: integer`, the `id` of the member to remove.
- `name: /model/member-name`, their name.

View:
1. [question] Text asking whether to remove `name` from the
   association.
2. [message] Message; initially hidden; free while a call of
   ./remove-click waits for its answer.
3. [cancel] Button `Annuler` in French, `Cancel` in English.
4. [remove] Button `Retirer` in French, `Remove` in English.

## remove-click

On:
- click on ./remove

Does:
- calls /api/remove-member

Outcomes:
- [signed-out], [not-managed], [unknown-member], [removed]
  - closes

No answer:
- [no-answer]
  - ./message shows that no valid answer came, and that
    the member may have been removed

## cancel-click

On:
- click on ./cancel

Does:
- closes
