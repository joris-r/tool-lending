# Security

## Assets

- The integrity of the pages and answers the app serves.

## Actors

- An anonymous client: anyone on the internet, sending any request.
- A foreign page: a page of another site, open in a visitor's
  browser.

## Boundaries

- The HTTP interface, open to the internet: visitors, anonymous
  clients and foreign pages.

## Threats

### The HTTP interface

- [framing] A foreign page shows the app's pages in a frame, to make a
  visitor click them unknowingly.
  - Mitigated: answers forbid framing.
    - /operations/general/framing
- [sniffing] A foreign page has a visitor's browser read an answer of
  the app as another type than it declares, such as a script.
  - Mitigated: answers forbid type sniffing.
    - /operations/general/nosniff
- [injection] An anonymous client gets its input rendered as markup
  in a page.
  - Mitigated: React's escaping, no raw HTML.
    - /technical/stack
- [dependency] A known vulnerability in a dependency is exploited
  through the HTTP interface.
  - Mitigated: dependency audit before every commit.
    - /technical/test-and-quality-policy
- [flood] An anonymous client floods the server with requests.
  - Accepted: the server's availability, left to the host's reverse
    proxy.
