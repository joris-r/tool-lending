# Tool lending: Page My associations

Route:
- `/associations`

View:
1. [title] Document title: `Mes associations` in French,
   `My associations` in English.
2. [header] Component Header.
3. [heading] Heading `Mes associations` in French, `My associations`
   in English.
4. [content] Content area; initially empty.
   1. [sign-in-needed] Text that signing in is needed to see one's
      associations.
   2. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   3. [list] The names of the associations of the last ./show/result,
      one per line, in their order, each a link.
   4. [none] Text that the account manages no association yet.
   5. [unavailable] Text that the associations cannot be shown for
      now.
   6. [creation] Creation form.
      1. [name] Text field labelled `Nom de l'association` in French,
         `Association name` in English; initially empty.
      2. [create] Button `Créer l'association` in French,
         `Create association` in English; disabled while a run of
         ./create-click waits.
      3. [message] Message; initially hidden; free while a run of
         ./create-click waits for its answer.

Rules:
- [waiting-enter] While ./create is disabled, enter on ./name does
  nothing.

Events:
- [show] On any of:
  - arrival
  - /ui/component-header/sign-out-click/ended
  - /ui/component-header/sign-out-click/no-answer
  - ./create-click/created

  Does:
  - runs /operations/list-associations

  Outcomes:
  - [signed-out]
    - ./content shows only ./sign-in-needed, ./sign-in
  - [result]
    - ./content shows only ./list if it holds an association, ./none
      otherwise, ./creation

  No answer:
  - [no-answer]
    - ./content shows only ./unavailable

- [create-click] On any of:
  - click on ./create
  - enter on ./name

  Does:
  - runs /operations/create-association with `name` from ./name

  Outcomes:
  - [signed-out]
    - ./content shows only ./sign-in-needed, ./sign-in
    - ./message hidden
  - [invalid-name]
    - ./message shows the rule of /model/association-name/form
  - [taken]
    - ./message shows that the name is taken
  - [created]
    - ./name empty
    - ./message hidden

  No answer:
  - [no-answer]
    - ./message shows that the association cannot be created for
      now

- [sign-in-click] On click on ./sign-in:
  - goes to Page Sign-in

- [open] On click on a name of ./list:
  - goes to Page Association of that association's slug
