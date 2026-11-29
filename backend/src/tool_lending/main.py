"""Entry point of the server, configured by environment variables."""

import os
from pathlib import Path

import uvicorn

from tool_lending.app import create_app

FRONTEND_DIR = Path(__file__).parent / "frontend"


def main() -> None:
    app = create_app(
        database_path=Path(os.environ.get("DATABASE_PATH", "tool-lending.db")),
        frontend_dir=FRONTEND_DIR,
    )
    uvicorn.run(
        app,
        host=os.environ.get("HOST", "127.0.0.1"),
        port=int(os.environ.get("PORT", "8000")),
    )


if __name__ == "__main__":
    main()
