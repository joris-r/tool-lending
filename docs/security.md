# Tool lending: security

Assets:
- The integrity of the pages and answers the app serves.
- The accounts: their passwords, and the sessions that act as them.
- The associations, and who manages them.
- The members of each association: their names, phones and emails,
  personal data under Law 25.

Actors:
- An anonymous client: anyone on the internet, sending any request.
- A foreign page: a page of another site, open in a visitor's
  browser.
- A database reader: anyone who gets a copy of the database, such as
  a backup.

Trust:
- The managers of an association trust each other.

## The HTTP interface

Exposes:
- The app's pages and API, open to the internet, for visitors,
  anonymous clients and foreign pages.

Threats:
- [!framing] A foreign page shows the app's pages in a frame, to make a
  visitor click them unknowingly.
  - Mitigated: answers forbid framing.
    - /api/general/framing
- [!sniffing] A foreign page has a visitor's browser read an answer of
  the app as another type than it declares, such as a script.
  - Mitigated: answers forbid type sniffing.
    - /api/general/nosniff
- [!injection] An anonymous client gets its input rendered as markup
  in a page.
  - Mitigated: React's escaping, no raw HTML.
    - /technical/frontend/escaping
- [!dependency] A known vulnerability in a dependency is exploited
  through the HTTP interface.
  - Mitigated: dependency audit before every commit.
    - /technical/general/every-commit
- [!flood] An anonymous client floods the server with requests.
  - Accepted: the server's availability, password hashing included,
    left to the host's reverse proxy.
- [!session-theft] An anonymous client gets a visitor's session, and
  acts as their account.
  - Mitigated: an unguessable token, in a cookie that scripts cannot
    read and that travels only over HTTPS.
    - /technical/backend/session-token
    - /api/general/session-cookie
- [!cross-site] A foreign page has a visitor's browser sign up, sign
  in, sign out, create an association, register or remove a member,
  or reads the login it is signed in as, its associations or their
  members.
  - Mitigated: the session cookie is not sent from other sites, and
    the API takes only JSON bodies in a `POST`.
    - /api/general/session-cookie
    - /api/general/json
- [password-guessing] An anonymous client guesses the password of an
  account by trying many.
  - Mitigated: 10 failures in a row lock the account's sign-in for 15
    minutes.
    - /users/operations/sign-in/lock
    - /users/operations/sign-in/wrong
    - /users/operations/sign-in/locked
  - Accepted: anyone can lock an account's sign-in, 15 minutes at a
    time; a few common passwords tried on many logins.
- [!enumeration] An anonymous client learns whether a login exists.
  - Accepted: every login, through sign-up.
- [!unsigned] An anonymous client lists an account's associations,
  creates one, shows one, or registers or removes a member, without
  being signed in as an account.
  - Mitigated: each is refused without a signed-in account.
    - /operations/list-associations/signed-out
    - /operations/create-association/signed-out
    - /operations/show-association/signed-out
    - /operations/register-member/signed-out
    - /operations/remove-member/signed-out
- [!foreign-list] An anonymous client, signed in as its own account,
  lists the associations another account manages.
  - Mitigated: the list holds only the associations of the signed-in
    account.
    - /operations/list-associations/result
- [!foreign-members] An anonymous client, signed in as its own
  account, reads, registers or removes the members of an association
  it does not manage.
  - Mitigated: each is refused, with the same answer as for an
    unknown slug.
    - /operations/show-association/not-managed
    - /operations/register-member/not-managed
    - /operations/remove-member/not-managed
    - /api/show-association/not-managed
    - /api/register-member/not-managed
    - /api/remove-member/not-managed
- [!foreign-member-id] An anonymous client, signed in as the manager
  of an association, removes a member of another association by
  giving its id with the slug of its own.
  - Mitigated: only a member of the association of the slug is
    removed.
    - /operations/remove-member/unknown-member
- [!member-count] An anonymous client learns how many members the
  installation holds.
  - Accepted: roughly how many members were ever registered in all
    the associations, and how many between two times, from the ids of
    the members of an association it manages.
- [!name-probing] An anonymous client learns whether an association
  name is taken.
  - Accepted: every association name, and which slugs are taken,
    through creation.
- [!name-squatting] An anonymous client creates many associations, to
  take names others want.
  - Accepted: any free name, without limit, until the operator removes
    it from the database.
- [!mass-sign-up] An anonymous client creates many accounts.
  - Accepted: accounts without limit, bounded by the reverse proxy's
    flood limits.

## The database file

Exposes:
- The stored data, for database readers.

Threats:
- [!password-leak] A database reader recovers passwords, or uses
  sessions.
  - Mitigated: passwords and session tokens are stored only as
    hashes.
    - /technical/backend/password-hash
    - /technical/backend/session-token
  - Accepted: the logins, the associations and their managers, and
    offline guesses at weak passwords.
- [!member-leak] A database reader reads the members' names, phones
  and emails.
  - Accepted: all of them, stored in clear; the protection of the
    database file and its backups is left to the host.
