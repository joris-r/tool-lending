# Tool lending: Page Association

Route:
- `/associations/<slug>`

View:
1. [title] Document title: the association's name of the last
   ./show/result; the text of /ui/component-header/app-name before
   it.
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
   5. [members] The members of the last ./show/result, one per row,
      in their order, under the headings `Nom`, `Téléphone`,
      `Courriel` in French, `Name`, `Phone`, `Email` in English: name,
      phone and email, each empty when the member has none, then
      ./remove.
      1. [remove] Button `Retirer` in French, `Remove` in English.
   6. [none] Text that the association has no member yet.
   7. [registration] Component Member registration, given `slug` from
      the route.
5. [removal] Dialog Member removal, closed.

## show

On:
- arrival
- /users/operations/sign-out: any answer or none
- /operations/register-member: signed-out, not-managed, registered
- /operations/remove-member: any answer or none

Does:
- runs /operations/show-association

Outcomes:
- [signed-out]
  - ./content shows only ./sign-in-needed, ./sign-in
- [not-managed]
  - ./content shows only ./not-found
- [result]
  - ./content shows only ./members if it holds a member, ./none
    otherwise, ./registration

No answer:
- [no-answer]
  - ./content shows only ./unavailable

## remove-click

On:
- click on ./remove

Does:
- opens ./removal with `slug` from the route, `id` and `name` from
  the member of its row

## sign-in-click

On:
- click on ./sign-in

Does:
- goes to Page Sign-in
