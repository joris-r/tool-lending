# Tool lending: index

Purpose:
- A web application for neighbourhood associations in Quebec that lend
  tools to their members. One hosted installation serves several
  associations, each with its own data. Anyone signs up for an account;
  managers register members and keep a catalogue of tools; anyone on the
  internet browses the catalogue. A demo mode with sample data shows the
  features.
- The interface is in French by default, and in English at the
  visitor's choice. Member records will hold personal data under
  Quebec's Law 25.
- This version holds the home page, the accounts (sign-up, sign-in and
  sign-out), the creation of associations by their first manager, and
  the registration and removal of members by the managers.

Non-goals:
- No loan tracking: who borrowed a tool, or when it is due.
- No member accounts: member records are not tied to accounts.
- No payments, deposits or fees.
- No emails or notifications.
- No password change or recovery.

Depends on:
- [/users](users/README.md): visitors, accounts and sessions.

Documents:
- [technical.md](technical.md): stack, architecture, conventions,
  tests.
- [security.md](security.md): what is defended, from whom.
- [_design/](_design/): mockups of the look, checked by eye.
- [model.md](model.md): what is stored, sets the vocabulary.
- [operations.md](operations.md): what each action does to it.
- [migrations.md](migrations.md): how stored data of an earlier form
  reaches the model.
- [api.md](api.md): the HTTP interface the frontend calls.
- [_ui/](_ui/README.md): the pages, their components, and their events.
- [contents.md](contents.md): the authored texts, in French and
  English.
- [scenarios.md](scenarios.md): typical use.
