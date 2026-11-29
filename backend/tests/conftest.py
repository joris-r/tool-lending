from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from tool_lending.app import create_app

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


@pytest.fixture
def client(tmp_path: Path) -> Iterator[TestClient]:
    """A fresh installation, in its initial state."""
    frontend = tmp_path / "frontend"
    frontend.mkdir()
    (frontend / "index.html").write_text(INDEX_HTML, encoding="utf-8")
    (frontend / "assets").mkdir()
    (frontend / ASSET_PATH).write_text("export {};\n", encoding="utf-8")
    app = create_app(database_path=tmp_path / "test.db", frontend_dir=frontend)
    with TestClient(app) as test_client:
        yield test_client
    assert_invariants(app)


def assert_invariants(app: object) -> None:
    """Checked on the state after each test, through a new client on the
    same app."""
    from fastapi import FastAPI

    assert isinstance(app, FastAPI)
    with TestClient(app) as test_client:
        for language in ("fr", "en"):
            answer = test_client.get("/api/greeting", params={"language": language})
            # /model/greeting/every-language
            assert answer.status_code == 200
            # /model/greeting/not-empty
            assert answer.json()["text"] != ""
