# Tool lending: general

Part:
- /common/technical/frontend

Rules:
- [display-language] Every page is in `display.language`, and its
  `html` element carries it in its `lang` attribute.
- [navigation] Moving between pages does not reload the frontend.
- [unknown-language] A language kept by the browser that is not a
  /users/model/language is read as none.
- [undefined-answer] An answer for which the event has no outcome, e.g.
  a 500, counts as no answer.
