# Operations

## General

The frontend runs in the visitor's browser and calls the API on the
server: JSON in answer.

- [public] Anyone runs every operation.
- [framing] Every answer forbids browsers to show it inside a frame.
- [nosniff] Every answer forbids browsers to read it as another type
  than the one it declares.
- [malformed] A request to the API with an input missing or not of
  its type: refused, 422.
- [unknown-language] A language kept by the browser that is not a
  /model/language is read as no `language`.

## Initial state

- [greeting] The greeting holds, for each language, the welcome text
  of /contents/home-page in that language.
- [new-visitor] A browser that keeps nothing for the app is a visitor
  with no `language`.

## Show app

HTTP: `GET /`.

- [result] Answers 200 with the frontend, as HTML.

## Get greeting

HTTP: `GET /api/greeting?language=<language>`.

Inputs:
- `language: /model/language`

Cases:
- [result] Answers 200 with `{"text": "<text>"}`, the greeting's
  text in that language.

## Choose language

Runs in the browser, without a request.

Inputs:
- `language: /model/language`

Cases:
- [chosen] The visitor's `language` is the input.

Then:
- [kept] After no refusal, the visitor's `language` stays the same
  for the next visits of its browser, until it chooses again or the
  browser drops it.
