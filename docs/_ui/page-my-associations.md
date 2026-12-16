# Page My associations

At `/associations`.

## View

1. [title] Document title: `Mes associations` in French,
   `My associations` in English.
2. [header] Component Header.
3. [heading] Heading `Mes associations` in French, `My associations`
   in English.
4. [content] Content area; initially empty.
   1. [sign-in-needed] Text that signing in is needed to see one's
      associations.
   2. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   3. [list] The names of the associations, one per line, in their
      order, each a link.
   4. [none] Text that the account manages no association yet.
   5. [unavailable] Text that the associations cannot be shown for
      now.
   6. [name] Text field labelled `Nom de l'association` in French,
      `Association name` in English; initially empty.
   7. [create] Button `Créer l'association` in French,
      `Create association` in English.
   8. [message] Message; initially hidden; free while a run of
      ./events/create waits for its answer.

## Events

- [list] On any of:
  - arrival
  - /ui/component-header/events/sign-out/ended
  - /ui/component-header/events/sign-out/no-answer
  - ./events/create/created

  Does:
  - runs /operations/list-associations

  Outcomes:
  - [signed-out]
    - ./view/content shows ./view/sign-in-needed, then ./view/sign-in
  - [result]
    - ./view/content shows ./view/list when it holds an association,
      ./view/none otherwise, then ./view/name, ./view/create and
      ./view/message
  - [no-answer]
    - ./view/content shows ./view/unavailable

- [create] On any of:
  - click on ./view/create
  - enter on ./view/name

  Does:
  - runs /operations/create-association with `name` from ./view/name

  Outcomes:
  - [signed-out]
    - ./view/content shows ./view/sign-in-needed, then ./view/sign-in
  - [invalid-name]
    - ./view/message shows the rule of /model/association-name/form
  - [taken]
    - ./view/message shows that the name is taken
  - [created]
    - ./view/name empty
    - ./view/message hidden
  - [no-answer]
    - ./view/message shows that the association cannot be created for
      now

- [sign-in] On click on ./view/sign-in:
  - goes to Page Sign-in

- [open] On click on a name of ./view/list:
  - goes to Page Association of that association's slug
