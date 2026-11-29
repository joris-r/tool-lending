# Model

## Language

A language of the interface.

- [languages] `fr` or `en`.

## Visitor

A browser using the app.

- `language: optional /model/language`, the language the visitor
  chose; absent until they choose one.

Display language: the visitor's `language`, or `fr` when absent.

## Greeting

The welcome text of the Home page.

- `texts: map from /model/language to string`
  - [every-language] Holds a text for each language.
  - [not-empty] No text is empty.

## Installation

The state: everything the app stores.

- `greeting: /model/greeting`, in the database.
- `visitors: set of /model/visitor`, each kept by its own browser.
