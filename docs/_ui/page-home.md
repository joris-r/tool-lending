# Tool lending: Page Home

Route:
- `/`

View:
1. [title] Document title: the app name of /contents/home-page.
2. [header] Component Header.
3. [welcome] The welcome text; initially empty.

Events:
- [greet] On any of:
  - arrival
  - /ui/component-header/language-switch-click/chosen

  Does:
  - ./welcome empty
  - runs /operations/get-greeting with `language` from
    `display-language(visitor)`

  Outcomes:
  - [result]
    - ./welcome shows its text

  No answer:
  - [no-answer]
    - ./welcome shows the unavailable message of
      /contents/home-page
