"""Print the API's OpenAPI schema, from which the frontend's types are
generated."""

import json
import tempfile
from pathlib import Path

from tool_lending.app import create_app


def main() -> None:
    with tempfile.TemporaryDirectory() as directory:
        app = create_app(Path(directory) / "unused.db", Path(directory))
        print(json.dumps(app.openapi(), indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
