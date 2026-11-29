import pytest
from fastapi.testclient import TestClient

from .conftest import ENGLISH_WELCOME, FRENCH_WELCOME


# /operations/get-greeting/result
# /operations/initial-state/greeting
# /operations/general/public
@pytest.mark.parametrize(
    ("language", "text"), [("fr", FRENCH_WELCOME), ("en", ENGLISH_WELCOME)]
)
def test_greeting_in_each_language(
    client: TestClient, language: str, text: str
) -> None:
    answer = client.get("/api/greeting", params={"language": language})
    assert answer.status_code == 200
    assert answer.json() == {"text": text}


# /model/language/languages
# /operations/general/malformed
@pytest.mark.parametrize("language", ["de", "FR", "", "fr-CA"])
def test_greeting_in_another_language_is_refused(
    client: TestClient, language: str
) -> None:
    answer = client.get("/api/greeting", params={"language": language})
    assert answer.status_code == 422


# /operations/general/malformed
def test_greeting_without_language_is_refused(client: TestClient) -> None:
    answer = client.get("/api/greeting")
    assert answer.status_code == 422
