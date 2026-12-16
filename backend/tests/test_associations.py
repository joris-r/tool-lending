import json
from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient

from .conftest import INDEX_HTML, Browser, Clock
from .test_accounts import sign_out, sign_up


def create(client: TestClient, name: Any) -> Any:
    return client.post("/api/associations", json={"name": name})


def listed(client: TestClient) -> list[str]:
    answer = client.get("/api/associations")
    assert answer.status_code == 200
    body = answer.json()
    assert set(body) == {"associations"}
    names: list[str] = []
    for association in body["associations"]:
        assert set(association) == {"name", "slug"}
        names.append(association["name"])
    return names


def signed_up(browser: Browser, login: str) -> TestClient:
    """A browser of its own, signed in as a new account `login`."""
    client = browser()
    assert sign_up(client, login).status_code == 201
    return client


def assert_signed_out_refusal(answer: Any) -> None:
    assert answer.status_code == 401
    assert answer.json() == {"error": "signed-out"}


# --- Initial state and List associations


# /operations/initial-state/no-associations
# /operations/list-associations/result
# /api/list-associations/result
def test_a_fresh_installation_has_no_association(browser: Browser) -> None:
    alice = signed_up(browser, "alice")
    assert listed(alice) == []
    # No name is taken.
    assert create(alice, "Outils partagés").status_code == 201


# /operations/list-associations/signed-out
# /api/list-associations/signed-out
# /api/general/refused
def test_listing_when_signed_out_is_refused(browser: Browser) -> None:
    assert_signed_out_refusal(browser().get("/api/associations"))

    alice = signed_up(browser, "alice")
    assert create(alice, "Outils partagés").status_code == 201
    assert sign_out(alice).status_code == 204
    assert_signed_out_refusal(alice.get("/api/associations"))


# /operations/list-associations/signed-out
# /api/list-associations/signed-out
# /operations/create-association/signed-out
# /api/create-association/signed-out
# /users/model/visitor/signed-in-account
def test_an_expired_session_is_signed_out(browser: Browser, clock: Clock) -> None:
    alice = signed_up(browser, "alice")
    assert create(alice, "Outils partagés").status_code == 201

    clock.advance(timedelta(days=30))
    assert_signed_out_refusal(alice.get("/api/associations"))
    assert_signed_out_refusal(create(alice, "Atelier Rosemont"))

    # Nothing was created by the refused call.
    bob = signed_up(browser, "bob")
    assert create(bob, "Atelier Rosemont").status_code == 201


# /operations/list-associations/result
# /api/list-associations/result
def test_the_list_holds_only_the_associations_the_account_manages(
    browser: Browser,
) -> None:
    alice = signed_up(browser, "alice")
    bob = signed_up(browser, "bob")
    assert create(alice, "Outils partagés").status_code == 201
    assert create(bob, "Atelier Rosemont").status_code == 201
    assert create(alice, "Bricothèque").status_code == 201

    assert listed(alice) == ["Bricothèque", "Outils partagés"]
    assert listed(bob) == ["Atelier Rosemont"]
    assert listed(signed_up(browser, "carol")) == []


# /operations/list-associations/result
# /api/list-associations/result
# /model/state/alphabetical
def test_the_list_is_in_alphabetical_order_ignoring_case_and_accents(
    browser: Browser,
) -> None:
    alice = signed_up(browser, "alice")
    for name in ["zèbre", "Édition", "abeille", "Banane", "Ébène", "cerise"]:
        assert create(alice, name).status_code == 201

    assert listed(alice) == [
        "abeille",
        "Banane",
        "cerise",
        "Ébène",
        "Édition",
        "zèbre",
    ]


# /operations/list-associations/result
# /api/list-associations/result
def test_the_list_follows_the_account_across_browsers(browser: Browser) -> None:
    alice = signed_up(browser, "alice")
    assert create(alice, "Outils partagés").status_code == 201

    elsewhere = browser()
    signed_in = elsewhere.post(
        "/api/signin", json={"login": "alice", "password": "correct horse"}
    )
    assert signed_in.status_code == 200
    assert listed(elsewhere) == ["Outils partagés"]


# --- Create association


# /operations/create-association/created
# /api/create-association/created
# /model/association/managed
def test_create_an_association(browser: Browser) -> None:
    alice = signed_up(browser, "alice")

    answer = create(alice, "Outils partagés")
    assert answer.status_code == 201
    assert answer.json() == {"name": "Outils partagés", "slug": "outils-partages"}

    assert listed(alice) == ["Outils partagés"]
    # Its only manager is the account that created it.
    assert listed(signed_up(browser, "bob")) == []


# /operations/create-association/created
# /api/create-association/created
# /model/association-name/form
@pytest.mark.parametrize(
    ("given", "stored"),
    [
        ("  Outils partagés  ", "Outils partagés"),
        ("\tOutils partagés\n", "Outils partagés"),
        (" Outils partagés ", "Outils partagés"),
        ("Outils  partagés", "Outils  partagés"),
    ],
)
def test_the_name_is_trimmed_of_unicode_whitespace(
    browser: Browser, given: str, stored: str
) -> None:
    alice = signed_up(browser, "alice")
    answer = create(alice, given)
    assert answer.status_code == 201
    assert answer.json()["name"] == stored
    assert listed(alice) == [stored]


# /model/association-name/form
# /operations/create-association/created
@pytest.mark.parametrize(
    "name",
    [
        "a",
        "a" * 100,
        "é" * 100,
        "😀" * 100,
        " " + "b" * 100 + " ",
        "Atelier n°3 — Villeray",
    ],
)
def test_create_with_a_valid_name(browser: Browser, name: str) -> None:
    alice = signed_up(browser, "alice")
    answer = create(alice, name)
    assert answer.status_code == 201
    assert answer.json()["name"] == name.strip()


# /operations/create-association/invalid-name
# /api/create-association/invalid-name
# /model/association-name/form
# /api/general/refused
@pytest.mark.parametrize(
    "name", ["", " ", " \t\n", "\u2003\u00a0", "a" * 101, "é" * 101, "😀" * 101]
)
def test_create_with_an_invalid_name_is_refused(browser: Browser, name: str) -> None:
    alice = signed_up(browser, "alice")
    answer = create(alice, name)
    assert answer.status_code == 422
    assert answer.json() == {"error": "invalid-name"}
    assert listed(alice) == []


# /operations/create-association/taken
# /api/create-association/taken
# /model/association/unique
# /api/general/refused
@pytest.mark.parametrize(
    "name",
    ["Outils partagés", "OUTILS PARTAGÉS", "outils partagés", "  Outils Partagés "],
)
@pytest.mark.parametrize("by", ["alice", "bob"])
def test_create_with_a_taken_name_is_refused(
    browser: Browser, name: str, by: str
) -> None:
    alice = signed_up(browser, "alice")
    bob = signed_up(browser, "bob")
    assert create(alice, "Outils partagés").status_code == 201

    answer = create(alice if by == "alice" else bob, name)
    assert answer.status_code == 409
    assert answer.json() == {"error": "name-taken"}

    assert listed(alice) == ["Outils partagés"]
    assert listed(bob) == []


# /operations/create-association/taken
# /model/association/unique
def test_names_are_compared_by_unicode_case_folding(browser: Browser) -> None:
    alice = signed_up(browser, "alice")
    assert create(alice, "Straße").status_code == 201

    answer = create(alice, "STRASSE")
    assert answer.status_code == 409
    assert answer.json() == {"error": "name-taken"}


# /operations/create-association/taken
# /operations/create-association/created
# /model/association/unique
def test_names_that_differ_by_an_accent_are_distinct(browser: Browser) -> None:
    alice = signed_up(browser, "alice")
    assert create(alice, "Édition").status_code == 201
    assert create(alice, "Edition").status_code == 201
    assert sorted(listed(alice)) == ["Edition", "Édition"]


# /operations/create-association/signed-out
# /api/create-association/signed-out
# /api/general/refused
def test_create_when_signed_out_is_refused(browser: Browser) -> None:
    anonymous = browser()
    assert_signed_out_refusal(create(anonymous, "Outils partagés"))

    alice = signed_up(browser, "alice")
    assert sign_out(alice).status_code == 204
    assert_signed_out_refusal(create(alice, "Outils partagés"))

    # Nothing was created.
    bob = signed_up(browser, "bob")
    assert create(bob, "Outils partagés").status_code == 201


# /operations/create-association/signed-out
# /api/create-association/signed-out
def test_signed_out_comes_before_an_invalid_or_taken_name(browser: Browser) -> None:
    alice = signed_up(browser, "alice")
    assert create(alice, "Outils partagés").status_code == 201

    anonymous = browser()
    assert_signed_out_refusal(create(anonymous, ""))
    assert_signed_out_refusal(create(anonymous, "Outils partagés"))


# /operations/create-association/invalid-name
# /api/create-association/invalid-name
def test_an_invalid_name_comes_before_a_taken_one(browser: Browser) -> None:
    alice = signed_up(browser, "alice")
    # 101 characters, the same as the stored name once case folded.
    assert create(alice, "ß" + "a" * 99).status_code == 201
    answer = create(alice, "SS" + "A" * 99)
    assert answer.status_code == 422
    assert answer.json() == {"error": "invalid-name"}


# --- General


# /api/general/malformed
@pytest.mark.parametrize("body", [{}, {"name": None}, {"name": 12}, {"title": "x"}])
def test_a_missing_or_mistyped_name_is_refused(
    browser: Browser, body: dict[str, Any]
) -> None:
    alice = signed_up(browser, "alice")
    assert alice.post("/api/associations", json=body).status_code == 422
    assert listed(alice) == []


# /api/general/json
@pytest.mark.parametrize(
    "content_type",
    [None, "text/plain", "application/x-www-form-urlencoded", "multipart/form-data"],
)
def test_a_create_not_declared_as_json_is_refused(
    browser: Browser, content_type: str | None
) -> None:
    alice = signed_up(browser, "alice")
    headers = {} if content_type is None else {"Content-Type": content_type}
    answer = alice.post(
        "/api/associations",
        content=json.dumps({"name": "Outils partagés"}),
        headers=headers,
    )
    assert answer.status_code == 415
    assert listed(alice) == []


# /api/general/framing
# /api/general/nosniff
def test_association_answers_forbid_framing_and_sniffing(browser: Browser) -> None:
    alice = signed_up(browser, "alice")
    answers = [
        alice.get("/api/associations"),
        create(alice, "Outils partagés"),
        create(alice, "Outils partagés"),
        create(alice, ""),
        browser().get("/api/associations"),
    ]
    for answer in answers:
        frame_options = answer.headers.get("x-frame-options", "").upper()
        policy = answer.headers.get("content-security-policy", "")
        assert frame_options == "DENY" or "frame-ancestors 'none'" in policy
        assert answer.headers.get("x-content-type-options") == "nosniff"


# /ui/page-my-associations
def test_show_the_my_associations_page(client: TestClient) -> None:
    answer = client.get("/associations")
    assert answer.status_code == 200
    assert answer.headers["content-type"].startswith("text/html")
    assert answer.text == INDEX_HTML
