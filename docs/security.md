# Security

## Assets

- The integrity of the pages and answers the app serves.
- The accounts: their passwords, and the sessions that act as them.
- The associations, and who manages them.

## Actors

- An anonymous client: anyone on the internet, sending any request.
- A foreign page: a page of another site, open in a visitor's
  browser.
- A database reader: anyone who gets a copy of the database, such as
  a backup.

## Boundaries

- The HTTP interface: the app's pages and API, open to the internet,
  for visitors, anonymous clients and foreign pages.
- The database file: the stored data, for database readers.

## Threats

### The HTTP interface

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
    - /technical/conventions/escaping
- [!dependency] A known vulnerability in a dependency is exploited
  through the HTTP interface.
  - Mitigated: dependency audit before every commit.
    - /technical/tests/checks
- [!flood] An anonymous client floods the server with requests.
  - Accepted: the server's availability, password hashing included,
    left to the host's reverse proxy.
- [!session-theft] An anonymous client gets a visitor's session, and
  acts as their account.
  - Mitigated: an unguessable token, in a cookie that scripts cannot
    read and that travels only over HTTPS.
    - /technical/conventions/session-token
    - /api/general/session-cookie
- [!cross-site] A foreign page has a visitor's browser sign up, sign
  in, sign out or create an association, or reads the login it is
  signed in as or its associations.
  - Mitigated: the session cookie is not sent from other sites, and
    the API takes only JSON bodies.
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
- [!unsigned] An anonymous client lists an account's associations, or
  creates one, without being signed in as an account.
  - Mitigated: both are refused without a signed-in account.
    - /operations/list-associations/signed-out
    - /operations/create-association/signed-out
- [!foreign-list] An anonymous client, signed in as its own account,
  lists the associations another account manages.
  - Mitigated: the list holds only the associations of the signed-in
    account.
    - /operations/list-associations/result
- [!name-probing] An anonymous client learns whether an association
  name is taken.
  - Accepted: every association name, through creation.
- [!name-squatting] An anonymous client creates many associations, to
  take names others want.
  - Accepted: any free name, without limit, until the operator removes
    it from the database.
- [!mass-sign-up] An anonymous client creates many accounts.
  - Accepted: accounts without limit, bounded by the reverse proxy's
    flood limits.

### The database file

- [!password-leak] A database reader recovers passwords, or uses
  sessions.
  - Mitigated: passwords and session tokens are stored only as
    hashes.
    - /technical/conventions/password-hash
    - /technical/conventions/session-token
  - Accepted: the logins, the associations and their managers, and
    offline guesses at weak passwords.
