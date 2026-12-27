# Tool lending: security

Assets:
- Pages: the integrity of the pages and answers the app serves.
- Accounts: their passwords, and the sessions that act as them.
- Associations: their names and slugs, and who manages them.
- Members: the names, phones and emails of the members of each
  association, personal data under Law 25.

Actors:
- An anonymous client: anyone on the internet, sending any request.
- A foreign page: a page of another site, open in a visitor's
  browser.
- A database reader: anyone who gets a copy of the database, such as
  a backup.
- A manager: an anonymous client signed in to an account that manages
  an association.

Trust:
- A manager: the associations they manage, and the members of those.

## The HTTP interface

Exposes:
- Pages, Accounts, for an anonymous client and a foreign page: through
  the app's pages and API, open to the internet.
- Associations, Members, for an anonymous client, a foreign page and a
  manager: through the API.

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
    - /common/technical/frontend/escaping
- [!dependency] An anonymous client exploits a known vulnerability in
  a dependency.
  - Mitigated: dependency audit on every push.
    - /common/technical/general/every-commit
  - Accepted: a vulnerability below high severity in a frontend
    dependency; any other, until a corrected version is deployed.
- [!flood] An anonymous client floods the server with requests.
  - Accepted: the server's availability, password hashing included,
    left to the host's reverse proxy.
- [!session-theft] An anonymous client gets a visitor's session, and
  acts as their account.
  - Mitigated: an unguessable token, in a cookie that scripts cannot
    read and that travels only over HTTPS.
    - /common/technical/backend/session-token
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
    time; a few common passwords tried on many logins; about 960
    guesses a day on one account, without end.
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
- [!foreign-list] An anonymous client, signed in as its own account, or
  a manager lists the associations another account manages.
  - Mitigated: the list holds only the associations of the signed-in
    account.
    - /operations/list-associations/result
- [!foreign-members] An anonymous client, signed in as its own
  account, or a manager reads, registers or removes the members of an
  association it does not manage, also by giving a member's id with
  the slug of its own association.
  - Mitigated: each is refused, with the same answer as for an
    unknown slug; only a member of the association of the slug is
    removed.
    - /operations/show-association/not-managed
    - /operations/register-member/not-managed
    - /operations/remove-member/not-managed
    - /operations/remove-member/unknown-member
    - /api/show-association/not-managed
    - /api/register-member/not-managed
    - /api/remove-member/not-managed
- [!member-count] A manager learns how many members the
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
- Accounts, Associations, Members, for a database reader: through a
  copy of the file.

Threats:
- [!password-leak] A database reader recovers passwords, or uses
  sessions.
  - Mitigated: passwords and session tokens are stored only as
    hashes.
    - /common/technical/backend/password-hash
    - /common/technical/backend/session-token
  - Accepted: the logins, the associations and their managers, and
    offline guesses at weak passwords.
- [!member-leak] A database reader reads the members' names, phones
  and emails.
  - Accepted: all of them, stored in clear; the protection of the
    database file and its backups is left to the host.
