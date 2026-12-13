# UI

## General

- [display-language] Every page is in the **display language**, and
  its `html` element carries it in its `lang` attribute.

## Home page

At `/`, run by /operations/show-app.

Shows:
- [title] as its document title, the app name of /contents/home-page;

then, top to bottom:
- [header] the app name, then the language switch: a button reading
  `English` when the **display language** is `fr`, `Français` when it
  is `en`;
- the welcome text, from /operations/get-greeting run with the
  **display language** when the page opens and when the
  **display language** changes; by state:
  - [loading] waiting for the answer: nothing in its place;
  - [welcome] answered 200: its text;
  - [unavailable] any other answer, a network failure, or no answer
    within a delay left free: the unavailable message of
    /contents/home-page.

Actions:
- [switch] The language switch clicked: runs
  /operations/choose-language with the other language; the Home page
  then shows in it, without reloading.
