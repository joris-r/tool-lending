# Page Home

At `/`.

## View

1. [title] Document title: the app name of /contents/home-page.
2. [header] Component Header.
3. [welcome] The welcome text; initially empty.

## Events

- [greet] On any of:
  - arrival
  - /ui/component-header/events/language-switch/chosen

  Does:
  - ./view/welcome empty
  - runs /operations/get-greeting with `language` from the
    **display language** of `visitor`

  Outcomes:
  - [result]
    - ./view/welcome shows its text
  - [no-answer]
    - ./view/welcome shows the unavailable message of
      /contents/home-page
