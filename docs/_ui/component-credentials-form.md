# Tool lending: Component Credentials form

Given:
- `label: string`, the text of its button.

View:
1. [login] Text field labelled `Identifiant` in French, `Login` in
   English; initially empty.
2. [password] Password field labelled `Mot de passe` in French,
   `Password` in English; initially empty.
3. [button] Button: `label`.

Events:
- [submit] On any of:
  - click on ./button
  - enter on ./login
  - enter on ./password

  Does:
  - raises submit with ./login, ./password
