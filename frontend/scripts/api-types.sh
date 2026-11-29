#!/usr/bin/env bash
# Generates the API types from the backend's OpenAPI schema into
# src/api/generated, or with --check, fails when they are out of date.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
(cd ../backend && uv run --quiet python -m tool_lending.openapi) > "$work/openapi.json"
if [[ "${1:-}" == "--check" ]]; then
  npx openapi-ts -p @hey-api/typescript -i "$work/openapi.json" -o "$work/generated" >/dev/null
  npx prettier --log-level warn --write "$work/generated"
  diff -r "$work/generated" src/api/generated
else
  npx openapi-ts -p @hey-api/typescript -i "$work/openapi.json" -o src/api/generated >/dev/null
  npx prettier --log-level warn --write src/api/generated
fi
