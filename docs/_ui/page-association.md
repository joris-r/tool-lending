# Tool lending: Page Association

Route:
- `/associations/<slug>`

View:
1. [title] Document title: the association's name of the last
   ./show/result; the app name of /contents/home-page before it.
2. [header] Component Header.
3. [heading] Heading: the association's name of the last
   ./show/result; empty before it.
4. [content] Content area; initially empty.
   1. [sign-in-needed] Text that signing in is needed to see the
      association.
   2. [sign-in] Link `Se connecter` in French, `Sign in` in English.
   3. [not-found] Text that none of the account's associations is at
      this address.
   4. [unavailable] Text that the association cannot be shown for
      now.
   5. [members] The members, one per row, in their order, under the
      headings `Nom`, `Téléphone`, `Courriel` in French, `Name`,
      `Phone`, `Email` in English: name, phone and email, each empty
      when the member has none, then ./remove.
      1. [remove] Button `Retirer` in French, `Remove` in English.
   6. [none] Text that the association has no member yet.
   7. [registration] Component Member registration, given `slug` from
      the route.
5. [removal] Dialog Member removal, closed.

Events:
- [show] On any of:
  - arrival
  - /ui/component-header/sign-out-click/ended
  - /ui/component-header/sign-out-click/no-answer
  - /ui/component-member-registration/register-click/signed-out
  - /ui/component-member-registration/register-click/not-managed
  - /ui/component-member-registration/register-click/registered
  - /ui/dialog-namesake/confirm-click/signed-out
  - /ui/dialog-namesake/confirm-click/not-managed
  - /ui/dialog-namesake/confirm-click/registered
  - /ui/dialog-member-removal/remove-click/signed-out
  - /ui/dialog-member-removal/remove-click/not-managed
  - /ui/dialog-member-removal/remove-click/unknown-member
  - /ui/dialog-member-removal/remove-click/removed
  - /ui/dialog-member-removal/remove-click/no-answer

  Does:
  - runs /operations/show-association

  Outcomes:
  - [signed-out]
    - ./content shows ./sign-in-needed, then ./sign-in
  - [not-managed]
    - ./content shows ./not-found
  - [result]
    - ./content shows ./members when it holds a member, ./none
      otherwise, then ./registration

  No answer:
  - [no-answer]
    - ./content shows ./unavailable

- [remove-click] On click on ./remove:
  - opens ./removal with `slug` from the route, `member` from the
    member of its row

- [sign-in-click] On click on ./sign-in:
  - goes to Page Sign-in
