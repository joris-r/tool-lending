# Tool lending: general

Part:
- /common/technical/frontend

Default inputs:
- `visitor`: the visitor of this browser.
- `now`: the server's clock, as /api/general gives it.

Rules:
- [display-language] Every page is in `display-language(visitor)`,
  and its `html` element carries it in its `lang` attribute.
- [navigation] Moving between pages does not reload the frontend.
- [unknown-language] A language kept by the browser that is not a
  /users/model/language is read as no `language`.
