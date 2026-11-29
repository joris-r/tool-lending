import pytest
from fastapi.testclient import TestClient

from .conftest import ASSET_PATH, INDEX_HTML

ANSWERS = [
    "/",
    "/api/greeting?language=fr",
    "/api/greeting?language=de",
    f"/{ASSET_PATH}",
]


# /operations/show-app/result
# /operations/general/public
def test_show_app(client: TestClient) -> None:
    answer = client.get("/")
    assert answer.status_code == 200
    assert answer.headers["content-type"].startswith("text/html")
    assert answer.text == INDEX_HTML


# /operations/general/framing
@pytest.mark.parametrize("path", ANSWERS)
def test_answers_forbid_framing(client: TestClient, path: str) -> None:
    headers = client.get(path).headers
    frame_options = headers.get("x-frame-options", "").upper()
    policy = headers.get("content-security-policy", "")
    assert frame_options == "DENY" or "frame-ancestors 'none'" in policy


# /operations/general/nosniff
@pytest.mark.parametrize("path", ANSWERS)
def test_answers_forbid_type_sniffing(client: TestClient, path: str) -> None:
    assert client.get(path).headers.get("x-content-type-options") == "nosniff"
