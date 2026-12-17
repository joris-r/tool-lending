import os
import sqlite3
from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from tool_lending.app import create_app

# Cheap password hashing for the tests (/technical/general).
os.environ["FAST_PASSWORD_HASH"] = "1"

INDEX_HTML = "<!doctype html><html><body><div id=root></div></body></html>"
ASSET_PATH = "assets/app.js"

FRENCH_WELCOME = (
    "Ce service permet aux associations de quartier de gérer le prêt "
    "d'outils entre leurs membres."
)
ENGLISH_WELCOME = (
    "This service lets neighbourhood associations manage tool lending "
    "among their members."
)

# The session cookie is Secure: the test browsers talk HTTPS.
BASE_URL = "https://testserver"


class Clock:
    """The server's time, moved forward by the tests."""

    def __init__(self) -> None:
        self.time = datetime(2026, 6, 1, 12, 0, tzinfo=UTC)

    def __call__(self) -> datetime:
        return self.time

    def advance(self, delta: timedelta) -> None:
        self.time += delta


type Browser = Callable[[], TestClient]


@pytest.fixture
def clock() -> Clock:
    return Clock()


@pytest.fixture
def database_path(tmp_path: Path) -> Path:
    return tmp_path / "test.db"


def stored_sessions(database_path: Path) -> int:
    """The number of sessions stored in the database."""
    with sqlite3.connect(database_path) as connection:
        (count,) = connection.execute("SELECT COUNT(*) FROM session").fetchone()
    assert isinstance(count, int)
    return count


@pytest.fixture
def app(tmp_path: Path, clock: Clock, database_path: Path) -> FastAPI:
    """A fresh installation, in its initial state."""
    frontend = tmp_path / "frontend"
    frontend.mkdir()
    (frontend / "index.html").write_text(INDEX_HTML, encoding="utf-8")
    (frontend / "assets").mkdir()
    (frontend / ASSET_PATH).write_text("export {};\n", encoding="utf-8")
    return create_app(database_path=database_path, frontend_dir=frontend, now=clock)


@pytest.fixture
def browser(app: FastAPI) -> Iterator[Browser]:
    """Opens a new browser on the installation: a client with its own
    cookies."""
    clients: list[TestClient] = []

    def open_browser() -> TestClient:
        test_client = TestClient(app, base_url=BASE_URL)
        test_client.__enter__()
        clients.append(test_client)
        return test_client

    yield open_browser
    for test_client in clients:
        test_client.__exit__(None, None, None)
    assert_invariants(app)


@pytest.fixture
def client(browser: Browser) -> TestClient:
    """A browser that never used the app."""
    return browser()


def assert_invariants(app: FastAPI) -> None:
    """Checked on the state after each test, through a new client on the
    same app."""
    with TestClient(app, base_url=BASE_URL) as test_client:
        for language in ("fr", "en"):
            answer = test_client.get("/api/greeting", params={"language": language})
            # /model/greeting/every-language
            assert answer.status_code == 200
            # /model/greeting/not-empty
            assert answer.json()["text"] != ""
