from pathlib import Path

from fastapi import FastAPI


def create_app(database_path: Path, frontend_dir: Path) -> FastAPI:
    """Build the app on the SQLite file at `database_path`, serving the
    frontend's build from `frontend_dir`."""
    return FastAPI()
