import pytest
from fastapi.testclient import TestClient
from httpx2 import Response

from .conftest import ASSET_PATH, INDEX_HTML

ANSWERS = [
    "/",
    "/signup",
    "/api/greeting?language=fr",
    "/api/account",
    "/api/greeting?language=de",
    f"/{ASSET_PATH}",
]


# /operations/show-app/result
# /operations/general/public
@pytest.mark.parametrize("path", ["/", "/signup", "/signin"])
def test_show_app(client: TestClient, path: str) -> None:
    answer = client.get(path)
    assert answer.status_code == 200
    assert answer.headers["content-type"].startswith("text/html")
    assert answer.text == INDEX_HTML


POSTS = [
    ("/api/signup", {"login": "alice", "password": "correct horse"}),
    ("/api/signup", {"login": "alice", "password": "correct horse"}),
    ("/api/signin", {"login": "alice", "password": "wrong horse"}),
    ("/api/signin", {"login": "alice", "password": "correct horse"}),
    ("/api/signin", {}),
    ("/api/signout", {}),
]


def post_answers(client: TestClient) -> list[Response]:
    """Answers of each POST route: created, refused, malformed, not JSON."""
    answers = [client.post(path, json=body) for path, body in POSTS]
    answers.append(client.post("/api/signout", content="{}"))
    return answers


# /operations/general/framing
@pytest.mark.parametrize("path", ANSWERS)
def test_answers_forbid_framing(client: TestClient, path: str) -> None:
    assert_forbids_framing(client.get(path))


# /operations/general/framing
def test_post_answers_forbid_framing(client: TestClient) -> None:
    for answer in post_answers(client):
        assert_forbids_framing(answer)


# /operations/general/nosniff
def test_post_answers_forbid_type_sniffing(client: TestClient) -> None:
    for answer in post_answers(client):
        assert answer.headers.get("x-content-type-options") == "nosniff"


def assert_forbids_framing(answer: Response) -> None:
    headers = answer.headers
    frame_options = headers.get("x-frame-options", "").upper()
    policy = headers.get("content-security-policy", "")
    assert frame_options == "DENY" or "frame-ancestors 'none'" in policy


# /operations/general/nosniff
@pytest.mark.parametrize("path", ANSWERS)
def test_answers_forbid_type_sniffing(client: TestClient, path: str) -> None:
    assert client.get(path).headers.get("x-content-type-options") == "nosniff"
