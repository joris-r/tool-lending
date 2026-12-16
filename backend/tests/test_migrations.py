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
# /model/association/new-slug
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
