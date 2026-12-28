import json
from datetime import UTC, datetime, timedelta
from email.utils import parsedate_to_datetime
from pathlib import Path
from typing import Any

import pytest
from fastapi.testclient import TestClient

from .conftest import Browser, Clock, stored_sessions

PASSWORD = "correct horse"
WRONG = "wrong horse"
CREDENTIALS = {"login": "alice", "password": PASSWORD}


def sign_up(client: TestClient, login: str, password: str = PASSWORD) -> Any:
    return client.post("/api/signup", json={"login": login, "password": password})


def sign_in(client: TestClient, login: str, password: str = PASSWORD) -> Any:
    return client.post("/api/signin", json={"login": login, "password": password})


def sign_out(client: TestClient) -> Any:
    return client.post("/api/signout", json={})


def signed_in_login(client: TestClient) -> str | None:
    answer = client.get("/api/account")
    assert answer.status_code == 200
    login = answer.json()["login"]
    assert login is None or isinstance(login, str)
    return login


def stored(browser: Browser, login: str, password: str = PASSWORD) -> None:
    """Signs `login` up from a browser of its own, then forgets it."""
    assert sign_up(browser(), login, password).status_code == 201


def fail(client: TestClient, login: str, times: int) -> None:
    for _ in range(times):
        answer = sign_in(client, login, WRONG)
        assert answer.status_code == 401
        assert answer.json() == {"error": "wrong-credentials"}


# --- Initial state and Get account


# /users/operations/general/no-accounts
# /users/operations/general/new-visitor
# /users/operations/get-account/no-login
# /api/get-account/no-login
def test_a_fresh_installation_has_no_account(client: TestClient) -> None:
    assert signed_in_login(client) is None
    answer = sign_in(client, "alice")
    assert answer.status_code == 401
    assert answer.json() == {"error": "wrong-credentials"}


# --- Sign up


# /users/operations/sign-up/created
# /api/sign-up/created
# /users/operations/start-session/started
# /users/operations/get-account/signed-in
# /api/get-account/signed-in
# /users/model/session/signed-in-account
# /users/model/account/lower-case
def test_sign_up_creates_an_account_and_signs_in(browser: Browser) -> None:
    client = browser()
    answer = sign_up(client, "Alice")
    assert answer.status_code == 201
    assert answer.json() == {"login": "alice"}
    assert signed_in_login(client) == "alice"

    elsewhere = browser()
    assert signed_in_login(elsewhere) is None
    assert sign_in(elsewhere, "alice").json() == {"login": "alice"}


# /users/operations/sign-up/created
# /api/sign-up/created
# /users/operations/start-session/started
def test_sign_up_keeps_the_other_accounts(browser: Browser) -> None:
    stored(browser, "alice")
    client = browser()
    assert sign_up(client, "bob", "battery staple").status_code == 201
    assert signed_in_login(client) == "bob"

    assert sign_in(browser(), "alice").status_code == 200
    assert sign_in(browser(), "bob", "battery staple").status_code == 200
    assert sign_in(browser(), "bob").status_code == 401


# /users/operations/sign-up/taken
# /api/sign-up/taken
# /users/model/account/unique
# /api/general/refused
@pytest.mark.parametrize("login", ["alice", "ALICE", "Alice"])
def test_sign_up_with_a_taken_login_is_refused(browser: Browser, login: str) -> None:
    stored(browser, "alice")
    client = browser()

    answer = sign_up(client, login, "another password")
    assert answer.status_code == 409
    assert answer.json() == {"error": "login-taken"}

    assert signed_in_login(client) is None
    assert sign_in(browser(), "alice").status_code == 200
    assert sign_in(browser(), "alice", "another password").status_code == 401


# /users/model/login/form
@pytest.mark.parametrize("login", ["abc", "a" * 32, "a.b_c-D9", "0-9", "ABC"])
def test_sign_up_with_a_valid_login(client: TestClient, login: str) -> None:
    answer = sign_up(client, login)
    assert answer.status_code == 201
    assert answer.json() == {"login": login.lower()}


# /users/model/login/form
# /api/general/malformed
@pytest.mark.parametrize(
    "login",
    ["", "ab", "a" * 33, "andré", "a b", "alice@home", " alice", "alice\n", "ａｂｃ"],
)
def test_sign_up_with_an_invalid_login_is_refused(
    client: TestClient, login: str
) -> None:
    assert sign_up(client, login).status_code == 422
    assert signed_in_login(client) is None


# /users/model/password/length
@pytest.mark.parametrize(
    "password",
    ["a" * 8, "é" * 8, "é" * 200, "x" * 256, "  spaced  ", "😀" * 8, "😀" * 256],
)
def test_sign_up_with_a_valid_password(browser: Browser, password: str) -> None:
    assert sign_up(browser(), "alice", password).status_code == 201
    assert sign_in(browser(), "alice", password).status_code == 200


# /users/model/password/length
# /api/general/malformed
@pytest.mark.parametrize(
    "password", ["", "a" * 7, "é" * 4, "x" * 257, "😀" * 4, "😀" * 257]
)
def test_sign_up_with_an_invalid_password_is_refused(
    browser: Browser, password: str
) -> None:
    client = browser()
    assert sign_up(client, "alice", password).status_code == 422
    assert signed_in_login(client) is None
    assert sign_up(browser(), "alice").status_code == 201


# /api/general/malformed
@pytest.mark.parametrize(
    "body",
    [
        {},
        {"login": "alice"},
        {"password": PASSWORD},
        {"login": 12345, "password": PASSWORD},
        {"login": "alice", "password": None},
    ],
)
@pytest.mark.parametrize("path", ["/api/signup", "/api/signin"])
def test_a_missing_or_mistyped_input_is_refused(
    client: TestClient, path: str, body: dict[str, Any]
) -> None:
    assert client.post(path, json=body).status_code == 422
    assert signed_in_login(client) is None


# --- General: JSON bodies only


# /api/general/json
@pytest.mark.parametrize(
    ("path", "body"),
    [
        ("/api/signup", CREDENTIALS),
        ("/api/signin", CREDENTIALS),
        ("/api/signout", {}),
    ],
)
@pytest.mark.parametrize(
    "content_type",
    [None, "text/plain", "application/x-www-form-urlencoded", "multipart/form-data"],
)
def test_a_post_not_declared_as_json_is_refused(
    browser: Browser, path: str, body: dict[str, str], content_type: str | None
) -> None:
    stored(browser, "alice")
    client = browser()
    assert sign_in(client, "alice").status_code == 200
    headers = {} if content_type is None else {"Content-Type": content_type}
    answer = client.post(path, content=json.dumps(body), headers=headers)
    assert answer.status_code == 415

    # Nothing changed: the visitor is still signed in as alice, and no
    # other account exists.
    assert signed_in_login(client) == "alice"
    assert sign_up(browser(), "alice").status_code == 409


# --- Sign in


# /users/operations/sign-in/signed-in
# /api/sign-in/signed-in
# /users/operations/start-session/started
# /users/model/session/signed-in-account
@pytest.mark.parametrize("login", ["alice", "ALICE", "Alice"])
def test_sign_in_ignores_the_case_of_the_login(browser: Browser, login: str) -> None:
    stored(browser, "alice")
    client = browser()

    answer = sign_in(client, login)
    assert answer.status_code == 200
    assert answer.json() == {"login": "alice"}
    assert signed_in_login(client) == "alice"


# /users/operations/sign-in/signed-in
# /api/sign-in/signed-in
# /users/operations/start-session/started
def test_sign_in_on_several_browsers(browser: Browser) -> None:
    stored(browser, "alice")
    stored(browser, "bob")
    first, second, third = browser(), browser(), browser()
    assert sign_in(first, "alice").status_code == 200
    assert sign_in(second, "alice").status_code == 200
    assert sign_in(third, "bob").status_code == 200

    assert signed_in_login(first) == "alice"
    assert signed_in_login(second) == "alice"
    assert signed_in_login(third) == "bob"


# /users/model/users/unique-token
def test_each_new_session_has_a_token_of_its_own(browser: Browser) -> None:
    stored(browser, "alice")
    answers = [
        sign_in(browser(), "alice"),
        sign_in(browser(), "alice"),
        sign_up(browser(), "bob"),
    ]
    # Again in a browser that already holds a session.
    client = browser()
    answers += [sign_in(client, "alice"), sign_in(client, "alice")]

    tokens = [token for answer in answers for token in answer.cookies.values()]
    assert len(tokens) == len(answers)
    assert len(set(tokens)) == len(tokens)


# /users/operations/sign-in/unknown
# /api/sign-in/unknown
# /api/general/refused
@pytest.mark.parametrize("login", ["bob", "alic", "alice2", "", "andré", "a" * 300])
def test_sign_in_with_an_unknown_login_is_refused(browser: Browser, login: str) -> None:
    stored(browser, "alice")
    client = browser()

    answer = sign_in(client, login)
    assert answer.status_code == 401
    assert answer.json() == {"error": "wrong-credentials"}
    assert signed_in_login(client) is None


# /users/operations/sign-in/wrong
# /api/sign-in/wrong
@pytest.mark.parametrize("password", [WRONG, "Correct horse", PASSWORD + " ", "", "x"])
def test_sign_in_with_a_wrong_password_is_refused(
    browser: Browser, password: str
) -> None:
    stored(browser, "alice")
    client = browser()

    answer = sign_in(client, "alice", password)
    assert answer.status_code == 401
    assert answer.json() == {"error": "wrong-credentials"}
    assert signed_in_login(client) is None


# /users/operations/sign-in/wrong
# /api/sign-in/wrong
# /users/operations/start-session/started
# /users/operations/sign-in/signed-in
# /api/sign-in/signed-in
# /users/model/account/failures
def test_nine_failures_do_not_lock(browser: Browser) -> None:
    stored(browser, "alice")
    client = browser()
    fail(client, "alice", 9)

    assert sign_in(client, "alice").status_code == 200
    assert signed_in_login(client) == "alice"


# /users/operations/sign-in/signed-in
# /api/sign-in/signed-in
# /users/model/account/failures
def test_a_sign_in_resets_the_failures(browser: Browser) -> None:
    stored(browser, "alice")
    client = browser()
    fail(client, "alice", 9)
    assert sign_in(client, "alice").status_code == 200

    fail(browser(), "alice", 9)
    assert sign_in(browser(), "alice").status_code == 200


# /users/operations/sign-in/wrong
# /api/sign-in/wrong
# /users/operations/sign-in/lock
# /api/sign-in/lock
# /users/operations/sign-in/locked
# /api/sign-in/locked
# /users/model/account/locked
# /api/general/refused
def test_ten_failures_lock_the_sign_in_for_15_minutes(
    browser: Browser, clock: Clock
) -> None:
    stored(browser, "alice")
    stored(browser, "bob")
    attacker = browser()
    fail(attacker, "alice", 10)

    for password in (PASSWORD, WRONG):
        answer = sign_in(attacker, "alice", password)
        assert answer.status_code == 429
        assert answer.json() == {"error": "locked"}
    owner = browser()
    assert sign_in(owner, "alice").status_code == 429
    assert signed_in_login(owner) is None
    # Only alice is locked.
    assert sign_in(browser(), "bob").status_code == 200

    clock.advance(timedelta(minutes=15) - timedelta(seconds=1))
    assert sign_in(owner, "alice").status_code == 429

    clock.advance(timedelta(seconds=1))
    assert sign_in(owner, "alice").status_code == 200
    assert signed_in_login(owner) == "alice"


# /users/operations/sign-in/wrong
# /api/sign-in/wrong
# /users/operations/sign-in/lock
# /api/sign-in/lock
# /users/model/account/failures
def test_a_lock_resets_the_failures(browser: Browser, clock: Clock) -> None:
    stored(browser, "alice")
    client = browser()
    fail(client, "alice", 10)
    clock.advance(timedelta(minutes=15))

    # Nine more failures after the lock do not lock again.
    fail(client, "alice", 9)
    assert sign_in(client, "alice").status_code == 200

    # Ten do.
    clock.advance(timedelta(minutes=1))
    fail(client, "alice", 10)
    assert sign_in(client, "alice").status_code == 429


# /users/operations/sign-in/locked
# /api/sign-in/locked
def test_failures_while_locked_do_not_extend_the_lock(
    browser: Browser, clock: Clock
) -> None:
    stored(browser, "alice")
    client = browser()
    fail(client, "alice", 10)
    clock.advance(timedelta(minutes=10))
    for _ in range(5):
        assert sign_in(client, "alice", WRONG).status_code == 429

    clock.advance(timedelta(minutes=5))
    assert sign_in(client, "alice").status_code == 200


# --- Sign out


# /users/operations/sign-out/ended
# /api/sign-out/ended
def test_sign_out_ends_the_session_of_its_browser_only(browser: Browser) -> None:
    stored(browser, "alice")
    here, there = browser(), browser()
    assert sign_in(here, "alice").status_code == 200
    assert sign_in(there, "alice").status_code == 200

    answer = sign_out(here)
    assert answer.status_code == 204
    assert signed_in_login(here) is None
    assert signed_in_login(there) == "alice"


# /users/operations/sign-out/ended
# /api/sign-out/ended
def test_sign_out_when_signed_out(client: TestClient) -> None:
    assert sign_out(client).status_code == 204
    assert signed_in_login(client) is None


# /users/operations/sign-out/ended
# /api/sign-out/ended
# /users/model/session/signed-in-account
def test_a_session_signed_out_is_no_longer_stored(browser: Browser) -> None:
    stored(browser, "alice")
    client = browser()
    assert sign_in(client, "alice").status_code == 200
    kept = dict(client.cookies)
    assert kept
    assert sign_out(client).status_code == 204

    replay = browser()
    replay.cookies.update(kept)
    assert signed_in_login(replay) is None


# --- Sessions


# /users/model/session/signed-in-account
def test_an_unknown_session_is_read_as_none(browser: Browser) -> None:
    stored(browser, "alice")
    client = browser()
    assert sign_in(client, "alice").status_code == 200
    names = list(dict(client.cookies))

    forged = browser()
    for name in names:
        forged.cookies.set(name, "not-a-session-token")
    assert signed_in_login(forged) is None


# /users/model/session/active
# /users/model/session/signed-in-account
@pytest.mark.parametrize("start", ["sign-up", "sign-in"])
def test_a_session_lasts_30_days(browser: Browser, clock: Clock, start: str) -> None:
    client = browser()
    if start == "sign-up":
        assert sign_up(client, "alice").status_code == 201
    else:
        stored(browser, "alice")
        assert sign_in(client, "alice").status_code == 200

    clock.advance(timedelta(days=30) - timedelta(seconds=1))
    assert signed_in_login(client) == "alice"

    clock.advance(timedelta(seconds=1))
    assert signed_in_login(client) is None
    # The account itself remains.
    assert sign_in(client, "alice").status_code == 200
    assert signed_in_login(client) == "alice"


# /users/operations/start-session/started
# /users/model/session/active
@pytest.mark.parametrize("start", ["sign-up", "sign-in"])
def test_a_new_session_purges_the_sessions_no_longer_active(
    browser: Browser, clock: Clock, database_path: Path, start: str
) -> None:
    stored(browser, "alice")
    clock.advance(timedelta(seconds=1))
    bob = browser()
    assert sign_up(bob, "bob").status_code == 201
    assert stored_sessions(database_path) == 2

    # Alice's session is 30 days old, no longer active; Bob's is not.
    clock.advance(timedelta(days=30) - timedelta(seconds=1))
    client = browser()
    if start == "sign-up":
        assert sign_up(client, "carol").status_code == 201
    else:
        assert sign_in(client, "alice").status_code == 200

    assert stored_sessions(database_path) == 2
    assert signed_in_login(bob) == "bob"
    assert signed_in_login(client) == ("carol" if start == "sign-up" else "alice")


# /users/model/session/active
def test_a_session_is_not_extended_by_use(browser: Browser, clock: Clock) -> None:
    client = browser()
    assert sign_up(client, "alice").status_code == 201
    for _ in range(29):
        clock.advance(timedelta(days=1))
        assert signed_in_login(client) == "alice"

    clock.advance(timedelta(days=1))
    assert signed_in_login(client) is None


# --- A browser already signed in


# /users/operations/sign-up/created
# /api/sign-up/created
# /users/operations/start-session/started
# /users/operations/sign-in/signed-in
# /api/sign-in/signed-in
@pytest.mark.parametrize("start", ["sign-up", "sign-in"])
def test_a_new_session_replaces_the_signed_in_account(
    browser: Browser, start: str
) -> None:
    stored(browser, "bob")
    client = browser()
    assert sign_up(client, "alice").status_code == 201
    if start == "sign-up":
        assert sign_up(client, "carol").status_code == 201
        assert signed_in_login(client) == "carol"
    else:
        assert sign_in(client, "bob").status_code == 200
        assert signed_in_login(client) == "bob"


# /api/general/refused
# /users/operations/sign-up/taken
# /api/sign-up/taken
# /users/operations/sign-in/unknown
# /api/sign-in/unknown
# /users/operations/sign-in/wrong
# /api/sign-in/wrong
# /users/operations/sign-in/lock
# /api/sign-in/lock
# /users/operations/sign-in/locked
# /api/sign-in/locked
def test_a_refusal_keeps_the_signed_in_account(browser: Browser) -> None:
    stored(browser, "bob")
    client = browser()
    assert sign_up(client, "alice").status_code == 201

    assert sign_up(client, "bob").status_code == 409
    assert signed_in_login(client) == "alice"
    assert sign_in(client, "nobody").status_code == 401
    assert signed_in_login(client) == "alice"
    fail(client, "bob", 10)
    assert signed_in_login(client) == "alice"
    assert sign_in(client, "bob").status_code == 429
    assert signed_in_login(client) == "alice"


# /users/operations/sign-in/locked
# /api/sign-in/locked
# /api/general/refused
def test_attempts_while_locked_are_not_failures(browser: Browser, clock: Clock) -> None:
    stored(browser, "alice")
    client = browser()
    fail(client, "alice", 10)
    for _ in range(5):
        assert sign_in(client, "alice", WRONG).status_code == 429

    clock.advance(timedelta(minutes=15))
    fail(client, "alice", 5)
    assert sign_in(client, "alice").status_code == 200


def lifetime(attributes: set[str]) -> timedelta | None:
    """How long a cookie with these attributes is kept; none when it only
    lasts as long as its browser runs."""
    for attribute in attributes:
        if attribute.startswith("max-age="):
            return timedelta(seconds=int(attribute.removeprefix("max-age=")))
    for attribute in attributes:
        if attribute.startswith("expires="):
            expires = parsedate_to_datetime(attribute.removeprefix("expires="))
            return expires - datetime.now(UTC)
    return None


def cookie_attributes(response: Any) -> list[set[str]]:
    """The attributes of each cookie the response sets, in lower case."""
    return [
        {attribute.strip().lower() for attribute in header.split(";")[1:]}
        for header in response.headers.get_list("set-cookie")
    ]


# /api/general/session-cookie
@pytest.mark.parametrize("start", ["sign-up", "sign-in"])
def test_the_session_cookie_lasts_30_days_out_of_reach_of_scripts_and_sites(
    browser: Browser, start: str
) -> None:
    client = browser()
    if start == "sign-up":
        response = sign_up(client, "alice")
        assert response.status_code == 201
    else:
        stored(browser, "alice")
        response = sign_in(client, "alice")
        assert response.status_code == 200
    [attributes] = cookie_attributes(response)
    assert {"httponly", "secure", "samesite=strict"} <= attributes
    kept_for = lifetime(attributes)
    assert kept_for is not None
    assert abs(kept_for - timedelta(days=30)) < timedelta(minutes=1)
    # The token is in the cookie only.
    [token] = response.cookies.values()
    assert token
    assert token not in response.text


def clears(attributes: set[str]) -> bool:
    """Whether a cookie with these attributes is removed at once."""
    kept_for = lifetime(attributes)
    return kept_for is not None and kept_for <= timedelta(0)


# /api/general/session-cookie
def test_sign_out_clears_the_session_cookie_http_only_secure_and_same_site_strict(
    client: TestClient,
) -> None:
    assert sign_up(client, "alice").status_code == 201
    response = sign_out(client)
    assert response.status_code == 204
    assert any(
        {"httponly", "secure", "samesite=strict"} <= attributes and clears(attributes)
        for attributes in cookie_attributes(response)
    )
