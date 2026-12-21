# Tool lending: Dialog Member removal

Given:
- `slug: string`, the slug of the association.
- `member: /model/member`, the member to remove.

View:
1. [question] Text asking whether to remove `member.name` from the
   association.
2. [message] Message; initially hidden; free while a run of
   ./remove-click waits for its answer.
3. [cancel] Button `Annuler` in French, `Cancel` in English.
4. [remove] Button `Retirer` in French, `Remove` in English.

Events:
- [remove-click] On click on ./remove:
  - runs /operations/remove-member with `id` from `member.id`

  Outcomes:
  - [signed-out]
    - closes the dialog
  - [not-managed]
    - closes the dialog
  - [unknown-member]
    - closes the dialog
  - [removed]
    - closes the dialog

  No answer:
  - [no-answer]
    - ./message shows that the member cannot be removed for now

- [cancel-click] On click on ./cancel:
  - closes the dialog
