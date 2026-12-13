# Model

## Installation

The state: everything the app stores.

- `greeting: /model/greeting`, in the database.
- `visitors: set of /model/visitor`, each kept by its own browser.

## Language

A language of the interface.

- A `string`.

Invariants:
- [languages] `fr` or `en`.

## Visitor

A browser using the app.

Entity:
- `language: optional /model/language`, the language the visitor
  chose; absent until they choose one.

Definitions:
- [display-language] The **display language** of a visitor: its
  `language`, or `fr` when absent.

## Greeting

The welcome text of the Home page.

- `texts: map from /model/language to string`, the text in each
  language.

Invariants:
- [every-language] `texts` holds a text for each language.
- [not-empty] No text is empty.
