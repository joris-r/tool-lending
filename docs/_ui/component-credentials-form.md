# Tool lending: Component Credentials form

Given:
- `label: string`, the text of its button.
- `busy: boolean`, whether its button is disabled.

View:
1. [login] Text field labelled `Identifiant` in French, `Login` in
   English; initially empty.
2. [password] Password field labelled `Mot de passe` in French,
   `Password` in English; initially empty.
3. [button] Button: `label`; disabled while `busy`.

Statements:
- [busy-enter] While ./button is disabled, enter on ./login or on
  ./password does nothing.

Events:
- [submit] On any of:
  - click on ./button
  - enter on ./login
  - enter on ./password

  Does:
  - raises submit with ./login, ./password
