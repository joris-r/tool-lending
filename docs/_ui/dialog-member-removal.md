# Tool lending: Dialog Member removal

Given:
- `slug: string`, the slug of the association.
- `id: integer`, the `id` of the member to remove.
- `name: /model/member-name`, their name.

View:
1. [question] Text asking whether to remove `name` from the
   association.
2. [message] Message; initially hidden; free while a run of
   ./remove-click waits for its answer.
3. [cancel] Button `Annuler` in French, `Cancel` in English.
4. [remove] Button `Retirer` in French, `Remove` in English.

Events:
- [remove-click] On click on ./remove:
  - runs /operations/remove-member

  Outcomes:
  - [signed-out], [not-managed], [unknown-member], [removed]
    - closes

  No answer:
  - [no-answer]
    - ./message shows that the member cannot be removed for now

- [cancel-click] On click on ./cancel:
  - closes
