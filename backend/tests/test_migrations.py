import sqlite3
from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from fastapi.testclient import TestClient

from tool_lending.accounts import password_hasher
from tool_lending.database import MIGRATIONS, connect

from .conftest import BASE_URL
from .test_accounts import PASSWORD, sign_in

FRENCH_WELCOME = (
    "Ce service permet aux associations de quartier de gérer le prêt "
    "d'outils entre leurs membres."
)
ENGLISH_WELCOME = (
    "This service lets neighbourhood associations manage tool lending "
    "among their members."
)


def migrate_to(database_path: Path, revision: str) -> None:
    """Brings a database to the stored form of `revision`."""
    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS))
    with connect(database_path).begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, revision)


@pytest.fixture
def stored_0003(database_path: Path) -> Path:
    """Stored data of the form before association slugs: alice and bob
    manage associations stored out of alphabetical order, whose base slugs
    collide, also across managers."""
    migrate_to(database_path, "0003")
    password_hash = password_hasher().hash(PASSWORD)
    with sqlite3.connect(database_path) as connection:
        for account_id, login in [(1, "alice"), (2, "bob")]:
            connection.execute(
                "INSERT INTO account (id, login, password_hash, failures)"
                " VALUES (?, ?, ?, 0)",
                (account_id, login, password_hash),
            )
        for association_id, name, manager in [
            (1, "Outils partagés 2", 1),
            (2, "😀", 1),
            (3, "Outils partages", 1),
            (4, "Atelier!", 1),
            (5, "Outils partagés", 2),
            (6, "Atelier", 2),
        ]:
            connection.execute(
                "INSERT INTO association (id, name, name_key) VALUES (?, ?, ?)",
                (association_id, name, name.casefold()),
            )
            connection.execute(
                "INSERT INTO association_manager (association_id, account_id)"
                " VALUES (?, ?)",
                (association_id, manager),
            )
    return database_path


@pytest.fixture
def migrated(stored_0003: Path, app: FastAPI) -> Iterator[FastAPI]:
    """The app started on the stored data, which runs the migrations."""
    yield app


def signed_in(app: FastAPI, login: str) -> TestClient:
    client = TestClient(app, base_url=BASE_URL)
    client.__enter__()
    assert sign_in(client, login).status_code == 200
    return client


def listed(client: TestClient) -> dict[str, str]:
    answer = client.get("/api/associations")
    assert answer.status_code == 200
    return {item["name"]: item["slug"] for item in answer.json()["associations"]}


# /migrations/association-slugs/slugs
# /model/state/alphabetical
def test_stored_associations_get_their_slugs_in_alphabetical_order(
    migrated: FastAPI,
) -> None:
    alice = signed_in(migrated, "alice")
    bob = signed_in(migrated, "bob")
    try:
        slugs = {
            **listed(alice),
            **listed(bob),
        }
        # "Outils partages" and "Outils partagés" are equal in alphabetical
        # order, so either comes first; "Outils partagés 2" comes after
        # both, and its base slug is then taken.
        assert {slugs["Outils partages"], slugs["Outils partagés"]} == {
            "outils-partages",
            "outils-partages-2",
        }
        assert slugs["Outils partagés 2"] == "outils-partages-2-2"
        # "Atelier" and "Atelier!", of different managers, are equal in
        # alphabetical order, or "Atelier" comes first.
        assert {slugs["Atelier"], slugs["Atelier!"]} == {"atelier", "atelier-2"}
        assert slugs["😀"] == "association"
        assert len(slugs) == 6

        # Each association is reached by its slug, with no member.
        for client in (alice, bob):
            for name, slug in listed(client).items():
                shown = client.get(f"/api/associations/{slug}")
                assert shown.status_code == 200
                assert shown.json() == {"name": name, "slug": slug, "members": []}
    finally:
        alice.__exit__(None, None, None)
        bob.__exit__(None, None, None)


@pytest.fixture
def stored_0004(database_path: Path) -> Path:
    """Stored data of the form before the greeting removal: the greeting,
    and alice, who manages an association with a member."""
    migrate_to(database_path, "0004")
    password_hash = password_hasher().hash(PASSWORD)
    with sqlite3.connect(database_path) as connection:
        assert stored_tables(connection) >= {"greeting"}
        connection.execute(
            "INSERT INTO account (id, login, password_hash, failures)"
            " VALUES (1, 'alice', ?, 0)",
            (password_hash,),
        )
        connection.execute(
            "INSERT INTO association (id, name, name_key, slug)"
            " VALUES (1, 'Atelier', 'atelier', 'atelier')"
        )
        connection.execute(
            "INSERT INTO association_manager (association_id, account_id) VALUES (1, 1)"
        )
        connection.execute(
            "INSERT INTO member (id, association_id, name, phone, email)"
            " VALUES (1, 1, 'Bob', NULL, NULL)"
        )
    return database_path


def stored_tables(connection: sqlite3.Connection) -> set[str]:
    rows = connection.execute("SELECT name FROM sqlite_master WHERE type = 'table'")
    return {name for (name,) in rows}


# /migrations/greeting-removal/removed
def test_the_greeting_is_no_longer_stored(stored_0004: Path, app: FastAPI) -> None:
    alice = signed_in(app, "alice")
    try:
        # The rest of the stored data is kept.
        shown = alice.get("/api/associations/atelier")
        assert shown.status_code == 200
        assert shown.json()["name"] == "Atelier"
        assert [member["name"] for member in shown.json()["members"]] == ["Bob"]
    finally:
        alice.__exit__(None, None, None)

    with sqlite3.connect(stored_0004) as connection:
        tables = stored_tables(connection)
        assert "greeting" not in tables
        # Nor are its texts kept elsewhere.
        for table in tables:
            # The table names come from sqlite_master.
            query = f'SELECT * FROM "{table}"'  # noqa: S608
            for row in connection.execute(query):
                assert not {FRENCH_WELCOME, ENGLISH_WELCOME} & set(row)


@pytest.fixture
def stored_0005(database_path: Path) -> Path:
    """Stored data of the form before member ids: alice and bob each manage
    an association with members, one name in both."""
    migrate_to(database_path, "0005")
    password_hash = password_hasher().hash(PASSWORD)
    with sqlite3.connect(database_path) as connection:
        for account_id, login in [(1, "alice"), (2, "bob")]:
            connection.execute(
                "INSERT INTO account (id, login, password_hash, failures)"
                " VALUES (?, ?, ?, 0)",
                (account_id, login, password_hash),
            )
        for association_id, name, slug in [
            (1, "Atelier", "atelier"),
            (2, "Bricothèque", "bricotheque"),
        ]:
            connection.execute(
                "INSERT INTO association (id, name, name_key, slug)"
                " VALUES (?, ?, ?, ?)",
                (association_id, name, name.casefold(), slug),
            )
            connection.execute(
                "INSERT INTO association_manager (association_id, account_id)"
                " VALUES (?, ?)",
                (association_id, association_id),
            )
        for association_id, name, phone, email in [
            (1, "Jean Gagnon", None, "jean@exemple.ca"),
            (1, "Marie Tremblay", "514 555-0123", None),
            (2, "Marie Tremblay", None, None),
        ]:
            connection.execute(
                "INSERT INTO member (association_id, name, phone, email)"
                " VALUES (?, ?, ?, ?)",
                (association_id, name, phone, email),
            )
    return database_path


# /migrations/member-ids/ids
def test_stored_members_get_ids_no_other_member_has(
    stored_0005: Path, app: FastAPI
) -> None:
    alice = signed_in(app, "alice")
    bob = signed_in(app, "bob")
    try:
        shown = []
        for client, slug in [(alice, "atelier"), (bob, "bricotheque")]:
            answer = client.get(f"/api/associations/{slug}")
            assert answer.status_code == 200
            shown.append(answer.json()["members"])
        atelier, bricotheque = shown

        # The rest of the stored data is kept.
        def without_ids(found: list[dict[str, object]]) -> list[dict[str, object]]:
            return [
                {key: value for key, value in member.items() if key != "id"}
                for member in found
            ]

        assert without_ids(atelier) == [
            {"name": "Jean Gagnon", "phone": None, "email": "jean@exemple.ca"},
            {"name": "Marie Tremblay", "phone": "514 555-0123", "email": None},
        ]
        assert without_ids(bricotheque) == [
            {"name": "Marie Tremblay", "phone": None, "email": None}
        ]

        ids = [member["id"] for member in atelier + bricotheque]
        for member_id in ids:
            assert isinstance(member_id, int)
            assert not isinstance(member_id, bool)
        assert len(set(ids)) == len(ids)
    finally:
        alice.__exit__(None, None, None)
        bob.__exit__(None, None, None)
