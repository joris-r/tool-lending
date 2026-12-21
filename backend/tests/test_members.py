import json
import re
from datetime import timedelta
from typing import Any

import pytest
from fastapi.testclient import TestClient

from .conftest import INDEX_HTML, Browser, Clock
from .test_accounts import sign_in, sign_out
from .test_associations import create, signed_up

SLUG_FORM = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")


def created_slug(client: TestClient, name: str) -> str:
    answer = create(client, name)
    assert answer.status_code == 201
    body = answer.json()
    assert set(body) == {"name", "slug"}
    slug = body["slug"]
    assert isinstance(slug, str)
    return slug


def listed_slugs(client: TestClient) -> dict[str, str]:
    """The listed associations, name to slug."""
    answer = client.get("/api/associations")
    assert answer.status_code == 200
    return {item["name"]: item["slug"] for item in answer.json()["associations"]}


def assert_slugs_valid(*clients: TestClient) -> None:
    """The slugs of the associations the clients manage meet their form,
    and no two are the same."""
    slugs = [slug for client in clients for slug in listed_slugs(client).values()]
    # /model/association-slug/form
    for slug in slugs:
        assert 1 <= len(slug) <= 70
        assert SLUG_FORM.match(slug), slug
    # /model/association/unique-slug
    assert len(set(slugs)) == len(slugs)


def show(client: TestClient, slug: str) -> Any:
    return client.get(f"/api/associations/{slug}")


def register(
    client: TestClient,
    slug: str,
    name: Any,
    phone: Any = "",
    email: Any = "",
    confirmed: Any = False,
) -> Any:
    return client.post(
        f"/api/associations/{slug}/members",
        json={"name": name, "phone": phone, "email": email, "confirmed": confirmed},
    )


def members(client: TestClient, slug: str) -> list[dict[str, Any]]:
    answer = show(client, slug)
    assert answer.status_code == 200
    found = answer.json()["members"]
    assert isinstance(found, list)
    return found


def member_names(client: TestClient, slug: str) -> list[str]:
    return [member["name"] for member in members(client, slug)]


def without_id(member: dict[str, Any]) -> dict[str, Any]:
    """The member as answered, without its id, which must be an integer."""
    rest = dict(member)
    member_id = rest.pop("id")
    assert isinstance(member_id, int)
    assert not isinstance(member_id, bool)
    return rest


def members_without_ids(client: TestClient, slug: str) -> list[dict[str, Any]]:
    return [without_id(member) for member in members(client, slug)]


def member_id(client: TestClient, slug: str, name: str) -> int:
    """The id of the only member of the association named `name`."""
    found = [member["id"] for member in members(client, slug) if member["name"] == name]
    assert len(found) == 1
    member_id = found[0]
    assert isinstance(member_id, int)
    return member_id


def all_members(*clients: TestClient) -> dict[str, list[dict[str, Any]]]:
    """The members of every association the clients manage, by slug."""
    return {
        slug: members(client, slug)
        for client in clients
        for slug in listed_slugs(client).values()
    }


def assert_member_ids_unique(*clients: TestClient) -> None:
    """No two members of the associations the clients manage have the same
    id (/model/member/unique-id)."""
    found = [member for listed in all_members(*clients).values() for member in listed]
    for member in found:
        without_id(member)
    ids = [member["id"] for member in found]
    assert len(set(ids)) == len(ids)


def remove(client: TestClient, slug: str, member_id: Any) -> Any:
    return client.delete(f"/api/associations/{slug}/members/{member_id}")


def assert_refused(answer: Any, status: int, error: str) -> None:
    assert answer.status_code == status
    assert answer.json() == {"error": error}


def alice_with_association(browser: Browser) -> tuple[TestClient, str]:
    alice = signed_up(browser, "alice")
    return alice, created_slug(alice, "Outils partagés")


# --- Slugs


# /operations/create-association/created
# /api/create-association/created
# /api/list-associations/result
# /model/association/readable-slug
# /model/association-slug/form
@pytest.mark.parametrize(
    ("name", "slug"),
    [
        ("Outils partagés", "outils-partages"),
        ("  Outils partagés ", "outils-partages"),
        ("ABC", "abc"),
        ("Ébène", "ebene"),
        ("Çà et là", "ca-et-la"),
        ("Atelier 2026", "atelier-2026"),
        ("2026", "2026"),
        ("a", "a"),
        ("a" * 60, "a" * 60),
        ("a" * 58 + " b", "a" * 58 + "-b"),
        ("É" * 60, "e" * 60),
    ],
)
def test_a_readable_name_gets_its_readable_slug(
    browser: Browser, name: str, slug: str
) -> None:
    alice = signed_up(browser, "alice")
    assert created_slug(alice, name) == slug
    assert listed_slugs(alice) == {name.strip(): slug}
    assert_slugs_valid(alice)


# /operations/create-association/created
# /api/create-association/created
# /api/list-associations/result
# /model/association/readable-slug
# /model/association-slug/form
@pytest.mark.parametrize(
    "name",
    [
        "Outils partagés!",
        "Outils  partagés",
        "Outils\tpartagés",
        "Outils\u00a0partagés",
        "Atelier n°3 — Villeray",
        "--Atelier--",
        "Straße",
        "😀",
        "!!!",
        "a" * 61,
        "a" * 59 + " b",
        "a" * 100,
        # Digits other than ASCII ones are not ASCII digits.
        "Atelier ٣",
        "Atelier ３",
    ],
)
def test_a_name_without_readable_slug_gets_a_slug_of_its_form(
    browser: Browser, name: str
) -> None:
    alice = signed_up(browser, "alice")
    slug = created_slug(alice, name)
    assert listed_slugs(alice) == {name.strip(): slug}
    assert_slugs_valid(alice)


# /operations/create-association/created
# /model/association/readable-slug
# /model/association/unique-slug
# /model/association-slug/form
def test_a_taken_readable_slug_gives_another_free_slug(browser: Browser) -> None:
    alice = signed_up(browser, "alice")
    bob = signed_up(browser, "bob")
    assert created_slug(alice, "Outils partagés") == "outils-partages"
    # Another account's association takes a slug too.
    taken_by_bob = created_slug(bob, "Outils partages")
    assert taken_by_bob != "outils-partages"
    # Its readable slug, unless the free slug of the earlier name took it.
    taken_by_alice = created_slug(alice, "Outils partages 2")
    if taken_by_bob != "outils-partages-2":
        assert taken_by_alice == "outils-partages-2"

    # Every association keeps its own slug.
    assert listed_slugs(alice) == {
        "Outils partagés": "outils-partages",
        "Outils partages 2": taken_by_alice,
    }
    assert listed_slugs(bob) == {"Outils partages": taken_by_bob}
    # A readable slug still free is used, whatever associations exist.
    atelier = created_slug(bob, "Atelier")
    if "atelier" not in (taken_by_bob, taken_by_alice):
        assert atelier == "atelier"
    assert_slugs_valid(alice, bob)


# /operations/create-association/created
# /model/association/unique-slug
# /model/association-slug/form
def test_names_that_collide_get_distinct_slugs(browser: Browser) -> None:
    alice = signed_up(browser, "alice")
    bob = signed_up(browser, "bob")
    names = ["Atelier", "Atelier!", "Atelier?", "--Atelier--", "Atelier 2"]
    for name in names[:3]:
        created_slug(alice, name)
    for name in names[3:]:
        created_slug(bob, name)
    created_slug(alice, "a" * 100)
    created_slug(alice, "a" * 99 + "!")
    created_slug(bob, "😀")
    created_slug(bob, "!!!")
    assert len(listed_slugs(alice)) == 5
    assert len(listed_slugs(bob)) == 4
    assert_slugs_valid(alice, bob)


# --- Show association


# /operations/show-association/result
# /api/show-association/result
def test_a_new_association_has_no_member(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    answer = show(alice, slug)
    assert answer.status_code == 200
    assert answer.json() == {
        "name": "Outils partagés",
        "slug": "outils-partages",
        "members": [],
    }


# /operations/show-association/signed-out
# /api/show-association/signed-out
# /api/general/refused
# /model/association/managed-association
def test_show_when_signed_out_is_refused(browser: Browser, clock: Clock) -> None:
    alice, slug = alice_with_association(browser)
    assert_refused(show(browser(), slug), 401, "signed-out")
    assert_refused(show(browser(), "inconnue"), 401, "signed-out")

    clock.advance(timedelta(days=30))
    assert_refused(show(alice, slug), 401, "signed-out")


# /operations/show-association/not-managed
# /api/show-association/not-managed
# /model/association/managed-association
@pytest.mark.parametrize(
    "slug", ["inconnue", "OUTILS-PARTAGES", "outils-partages-2", "atelier-rosemont"]
)
def test_show_of_an_association_not_managed_is_refused(
    browser: Browser, slug: str
) -> None:
    alice, _ = alice_with_association(browser)
    bob = signed_up(browser, "bob")
    assert created_slug(bob, "Atelier Rosemont") == "atelier-rosemont"

    assert_refused(show(alice, slug), 404, "not-found")


# /operations/show-association/not-managed
# /api/show-association/not-managed
# /model/association/managed-association
def test_a_foreign_association_is_answered_as_an_unknown_slug(
    browser: Browser,
) -> None:
    _, slug = alice_with_association(browser)
    bob = signed_up(browser, "bob")
    foreign = show(bob, slug)
    unknown = show(bob, "inconnue")
    assert_refused(foreign, 404, "not-found")
    assert (foreign.status_code, foreign.json()) == (
        unknown.status_code,
        unknown.json(),
    )


# /operations/show-association/result
# /api/show-association/result
# /model/state/alphabetical
def test_members_are_shown_in_alphabetical_order(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    for name in ["zoé", "Émile", "anne", "Bruno", "Éric", "céline"]:
        assert register(alice, slug, name).status_code == 201

    assert member_names(alice, slug) == [
        "anne",
        "Bruno",
        "céline",
        "Émile",
        "Éric",
        "zoé",
    ]


# --- Register member


# /operations/register-member/registered
# /api/register-member/registered
# /operations/show-association/result
# /api/show-association/result
def test_register_a_member(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)

    answer = register(alice, slug, "Marie Tremblay", "514 555-0123", "marie@exemple.ca")
    assert answer.status_code == 201
    assert without_id(answer.json()) == {
        "name": "Marie Tremblay",
        "phone": "514 555-0123",
        "email": "marie@exemple.ca",
    }
    # The answer is the stored member, its id included.
    assert members(alice, slug) == [answer.json()]
    assert set(answer.json()) == {"id", "name", "phone", "email"}


# /operations/register-member/registered
# /api/register-member/registered
# /api/show-association/result
@pytest.mark.parametrize(
    ("given", "stored"),
    [
        (
            ("  Marie Tremblay\t", " 514 555-0123 ", " marie@exemple.ca\n"),
            {
                "name": "Marie Tremblay",
                "phone": "514 555-0123",
                "email": "marie@exemple.ca",
            },
        ),
        (
            ("Marie Tremblay", "", ""),
            {"name": "Marie Tremblay", "phone": None, "email": None},
        ),
        (
            ("\u3000Marie Tremblay\u2003", "\u00a0514 555-0123\u3000", ""),
            {"name": "Marie Tremblay", "phone": "514 555-0123", "email": None},
        ),
        (
            ("Marie Tremblay", "  ", "\u00a0"),
            {"name": "Marie Tremblay", "phone": None, "email": None},
        ),
        (
            ("Marie Tremblay", "", "marie@exemple.ca"),
            {"name": "Marie Tremblay", "phone": None, "email": "marie@exemple.ca"},
        ),
    ],
)
def test_registered_values_are_trimmed_and_empty_ones_are_none(
    browser: Browser, given: tuple[str, str, str], stored: dict[str, Any]
) -> None:
    alice, slug = alice_with_association(browser)
    answer = register(alice, slug, *given)
    assert answer.status_code == 201
    assert without_id(answer.json()) == stored
    assert members_without_ids(alice, slug) == [stored]


# /operations/register-member/registered
# /model/member-name/form
# /model/phone/form
# /model/email/form
@pytest.mark.parametrize(
    ("name", "phone", "email"),
    [
        ("M", "5", "a@b"),
        ("m" * 100, "5" * 30, "a" * 250 + "@b.c"),
        ("é" * 100, "+1 (514) 555-0123 poste 12", "marie.tremblay+outils@exemple.ca"),
        ("Marie  Tremblay", "514  555", "x@y"),
        (" " + "m" * 100 + " ", "\t" + "5" * 30 + " ", " " + "a" * 250 + "@b.c "),
    ],
)
def test_register_with_valid_values(
    browser: Browser, name: str, phone: str, email: str
) -> None:
    alice, slug = alice_with_association(browser)
    answer = register(alice, slug, name, phone, email)
    assert answer.status_code == 201
    assert without_id(answer.json()) == {
        "name": name.strip(),
        "phone": phone.strip(),
        "email": email.strip(),
    }


# /operations/register-member/signed-out
# /api/register-member/signed-out
# /api/general/refused
def test_register_when_signed_out_is_refused(browser: Browser, clock: Clock) -> None:
    alice, slug = alice_with_association(browser)
    assert_refused(register(browser(), slug, "Marie Tremblay"), 401, "signed-out")
    # Signed out comes first, before every other refusal.
    assert_refused(register(browser(), "inconnue", ""), 401, "signed-out")

    assert sign_out(alice).status_code == 204
    assert_refused(register(alice, slug, "Marie Tremblay"), 401, "signed-out")

    # An expired session is signed out.
    elsewhere = browser()
    assert sign_in(elsewhere, "alice").status_code == 200
    clock.advance(timedelta(days=30))
    assert_refused(register(elsewhere, slug, "Marie Tremblay"), 401, "signed-out")

    assert sign_in(elsewhere, "alice").status_code == 200
    assert member_names(elsewhere, slug) == []


# /operations/register-member/not-managed
# /api/register-member/not-managed
# /model/association/managed-association
def test_register_in_an_association_not_managed_is_refused(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    bob = signed_up(browser, "bob")

    for answer in [
        register(bob, slug, "Marie Tremblay"),
        register(alice, "inconnue", "Marie Tremblay"),
        # Not managed comes before an invalid value.
        register(bob, slug, "", "x" * 31, "pas un courriel"),
    ]:
        assert_refused(answer, 404, "not-found")

    assert member_names(alice, slug) == []


# /operations/register-member/invalid-name
# /api/register-member/invalid-name
# /model/member-name/form
@pytest.mark.parametrize(
    "name", ["", " ", "\t\n", "\u2003\u00a0", "\u3000", "m" * 101, "é" * 101]
)
def test_register_with_an_invalid_name_is_refused(browser: Browser, name: str) -> None:
    alice, slug = alice_with_association(browser)
    # An invalid name comes before an invalid phone or email.
    for phone, email in [("514 555-0123", ""), ("5" * 31, "pas un courriel")]:
        assert_refused(register(alice, slug, name, phone, email), 422, "invalid-name")
    assert member_names(alice, slug) == []


# /operations/register-member/invalid-phone
# /api/register-member/invalid-phone
# /model/phone/form
@pytest.mark.parametrize("phone", ["5" * 31, " " + "5" * 31 + " "])
def test_register_with_an_invalid_phone_is_refused(
    browser: Browser, phone: str
) -> None:
    alice, slug = alice_with_association(browser)
    # An invalid phone comes before an invalid email.
    for email in ["", "pas un courriel"]:
        assert_refused(
            register(alice, slug, "Marie Tremblay", phone, email), 422, "invalid-phone"
        )
    assert member_names(alice, slug) == []


# /operations/register-member/invalid-email
# /api/register-member/invalid-email
# /model/email/form
@pytest.mark.parametrize(
    "email",
    [
        "marie",
        "marie@",
        "@exemple.ca",
        "a@",
        "marie@@exemple.ca",
        "marie@exemple@ca",
        "marie tremblay@exemple.ca",
        "marie\u3000x@exemple.ca",
        "marie@exemple\u00a0.ca",
        "marie@exemple.ca x",
        "a" * 251 + "@b.c",
    ],
)
def test_register_with_an_invalid_email_is_refused(
    browser: Browser, email: str
) -> None:
    alice, slug = alice_with_association(browser)
    answer = register(alice, slug, "Marie Tremblay", "", email)
    assert_refused(answer, 422, "invalid-email")
    assert member_names(alice, slug) == []


# /operations/register-member/namesake
# /api/register-member/namesake
# /model/member/same-name
@pytest.mark.parametrize(
    "name", ["Marie Tremblay", "marie tremblay", "  MARIE TREMBLAY ", "Marie TREMBLAY"]
)
def test_a_same_name_unconfirmed_is_refused(browser: Browser, name: str) -> None:
    alice, slug = alice_with_association(browser)
    assert register(alice, slug, "Marie Tremblay", "514 555-0123").status_code == 201

    assert_refused(register(alice, slug, name), 409, "namesake")
    assert members_without_ids(alice, slug) == [
        {"name": "Marie Tremblay", "phone": "514 555-0123", "email": None}
    ]


# /operations/register-member/namesake
# /model/member/same-name
def test_same_names_are_compared_by_unicode_case_folding(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    assert register(alice, slug, "Straße").status_code == 201
    assert_refused(register(alice, slug, "STRASSE"), 409, "namesake")


# /operations/register-member/namesake
# /operations/register-member/registered
# /model/member/same-name
def test_names_that_differ_by_an_accent_are_not_the_same(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    assert register(alice, slug, "Émile").status_code == 201
    assert register(alice, slug, "Emile").status_code == 201
    assert sorted(member_names(alice, slug)) == ["Emile", "Émile"]


# /operations/register-member/invalid-phone
# /operations/register-member/invalid-email
# /operations/register-member/namesake
def test_an_invalid_value_comes_before_a_same_name(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    assert register(alice, slug, "Marie Tremblay").status_code == 201
    assert_refused(
        register(alice, slug, "Marie Tremblay", "5" * 31), 422, "invalid-phone"
    )
    assert_refused(
        register(alice, slug, "Marie Tremblay", "", "marie"), 422, "invalid-email"
    )


# /operations/register-member/registered
# /api/register-member/registered
# /model/member/same-name
def test_a_confirmed_same_name_is_registered(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    assert register(alice, slug, "Marie Tremblay", "514 555-0123").status_code == 201

    answer = register(alice, slug, "marie tremblay", confirmed=True)
    assert answer.status_code == 201
    assert without_id(answer.json()) == {
        "name": "marie tremblay",
        "phone": None,
        "email": None,
    }
    assert sorted(member_names(alice, slug)) == ["Marie Tremblay", "marie tremblay"]


# /operations/register-member/registered
# /api/register-member/registered
def test_confirmed_without_a_same_name_registers(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    answer = register(alice, slug, "Marie Tremblay", confirmed=True)
    assert answer.status_code == 201
    assert member_names(alice, slug) == ["Marie Tremblay"]


# /operations/register-member/registered
# /operations/register-member/namesake
# /operations/show-association/result
# /model/member/unique-id
def test_members_belong_to_their_association(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    other = created_slug(alice, "Atelier Rosemont")
    bob = signed_up(browser, "bob")
    bobs = created_slug(bob, "Bricothèque")

    assert register(alice, slug, "Marie Tremblay").status_code == 201
    # A same name in another association does not count.
    assert register(alice, other, "Marie Tremblay").status_code == 201
    assert register(bob, bobs, "MARIE TREMBLAY").status_code == 201
    assert register(alice, other, "Jean Roy").status_code == 201

    assert member_names(alice, slug) == ["Marie Tremblay"]
    assert member_names(alice, other) == ["Jean Roy", "Marie Tremblay"]
    assert member_names(bob, bobs) == ["MARIE TREMBLAY"]
    assert_member_ids_unique(alice, bob)


# /operations/register-member/registered
# /api/register-member/registered
# /api/show-association/result
# /model/member/unique-id
def test_each_registered_member_gets_an_id_no_other_member_has(
    browser: Browser,
) -> None:
    alice, slug = alice_with_association(browser)
    other = created_slug(alice, "Atelier Rosemont")
    bob = signed_up(browser, "bob")
    bobs = created_slug(bob, "Bricothèque")

    answered: list[dict[str, Any]] = []
    for client, where, name, confirmed in [
        (alice, slug, "Marie Tremblay", False),
        (alice, slug, "marie tremblay", True),
        (alice, other, "Marie Tremblay", False),
        (bob, bobs, "Marie Tremblay", False),
        (bob, bobs, "Jean Roy", False),
    ]:
        answer = register(client, where, name, confirmed=confirmed)
        assert answer.status_code == 201
        without_id(answer.json())
        answered.append(answer.json())

    # Each answer gives the id the member is shown with.
    shown = [member for found in all_members(alice, bob).values() for member in found]
    assert sorted(shown, key=lambda member: member["id"]) == sorted(
        answered, key=lambda member: member["id"]
    )
    assert_member_ids_unique(alice, bob)

    # A member registered after a removal has an id no stored member has.
    assert (
        remove(alice, other, member_id(alice, other, "Marie Tremblay")).status_code
        == 204
    )
    answer = register(alice, other, "Jean Roy")
    assert answer.status_code == 201
    without_id(answer.json())
    assert_member_ids_unique(alice, bob)


# --- Remove member


def alice_with_members(browser: Browser) -> tuple[TestClient, str]:
    """alice manages `Outils partagés`, with Jean Gagnon and Marie
    Tremblay."""
    alice, slug = alice_with_association(browser)
    for name in ["Jean Gagnon", "Marie Tremblay"]:
        assert register(alice, slug, name).status_code == 201
    return alice, slug


# /operations/remove-member/removed
# /api/remove-member/removed
# /model/member/unique-id
def test_remove_a_member(browser: Browser) -> None:
    alice, slug = alice_with_members(browser)
    # Members elsewhere, one of the same name.
    other = created_slug(alice, "Atelier Rosemont")
    assert register(alice, other, "Jean Gagnon").status_code == 201
    bob = signed_up(browser, "bob")
    bobs = created_slug(bob, "Bricothèque")
    assert register(bob, bobs, "Jean Gagnon").status_code == 201
    before = all_members(alice, bob)
    jean = member_id(alice, slug, "Jean Gagnon")

    answer = remove(alice, slug, jean)

    assert answer.status_code == 204
    assert answer.content == b""
    after = all_members(alice, bob)
    assert after[slug] == [
        member for member in before[slug] if member["name"] == "Marie Tremblay"
    ]
    # The other members are kept as they were.
    assert after[other] == before[other]
    assert after[bobs] == before[bobs]
    assert_member_ids_unique(alice, bob)


# /operations/remove-member/removed
# /api/remove-member/removed
def test_remove_the_last_member(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    assert register(alice, slug, "Marie Tremblay").status_code == 201

    answer = remove(alice, slug, member_id(alice, slug, "Marie Tremblay"))

    assert answer.status_code == 204
    assert members(alice, slug) == []


# /operations/remove-member/signed-out
# /api/remove-member/signed-out
# /api/general/refused
def test_remove_when_signed_out_is_refused(browser: Browser, clock: Clock) -> None:
    alice, slug = alice_with_members(browser)
    jean = member_id(alice, slug, "Jean Gagnon")
    before = members(alice, slug)

    assert_refused(remove(browser(), slug, jean), 401, "signed-out")
    # Signed out comes first, before every other refusal.
    assert_refused(remove(browser(), "inconnue", jean + 1000), 401, "signed-out")

    elsewhere = browser()
    assert sign_in(elsewhere, "alice").status_code == 200
    assert sign_out(alice).status_code == 204
    assert_refused(remove(alice, slug, jean), 401, "signed-out")

    # An expired session is signed out.
    clock.advance(timedelta(days=30))
    assert_refused(remove(elsewhere, slug, jean), 401, "signed-out")

    assert sign_in(elsewhere, "alice").status_code == 200
    assert members(elsewhere, slug) == before


# /operations/remove-member/not-managed
# /api/remove-member/not-managed
# /model/association/managed-association
def test_remove_in_an_association_not_managed_is_refused(browser: Browser) -> None:
    alice, slug = alice_with_members(browser)
    jean = member_id(alice, slug, "Jean Gagnon")
    bob = signed_up(browser, "bob")
    bobs = created_slug(bob, "Bricothèque")
    assert register(bob, bobs, "Jean Roy").status_code == 201
    before = all_members(alice, bob)

    for answer in [
        remove(bob, slug, jean),
        remove(alice, "inconnue", jean),
        remove(alice, "OUTILS-PARTAGES", jean),
        # The slug of bob's association, with the id of one of its members.
        remove(alice, bobs, member_id(bob, bobs, "Jean Roy")),
        # Not managed comes before an unknown member.
        remove(bob, slug, jean + 1000),
    ]:
        assert_refused(answer, 404, "not-found")

    assert all_members(alice, bob) == before


# /operations/remove-member/not-managed
# /api/remove-member/not-managed
def test_a_foreign_removal_is_answered_as_an_unknown_slug(browser: Browser) -> None:
    alice, slug = alice_with_members(browser)
    jean = member_id(alice, slug, "Jean Gagnon")
    bob = signed_up(browser, "bob")
    foreign = remove(bob, slug, jean)
    unknown = remove(bob, "inconnue", jean)
    assert_refused(foreign, 404, "not-found")
    assert (foreign.status_code, foreign.json()) == (
        unknown.status_code,
        unknown.json(),
    )


# /operations/remove-member/unknown-member
# /api/remove-member/unknown-member
# /api/general/refused
def test_remove_an_unknown_member_is_refused(browser: Browser) -> None:
    alice, slug = alice_with_members(browser)
    other = created_slug(alice, "Atelier Rosemont")
    assert register(alice, other, "Jean Gagnon").status_code == 201
    bob = signed_up(browser, "bob")
    bobs = created_slug(bob, "Bricothèque")
    assert register(bob, bobs, "Jean Roy").status_code == 201
    before = all_members(alice, bob)
    ids = {member["id"] for found in before.values() for member in found}
    unused = max(ids) + 1000

    for member in [
        unused,
        -1,
        # A member of another association of the same manager.
        member_id(alice, other, "Jean Gagnon"),
        # A member of an association of another manager.
        member_id(bob, bobs, "Jean Roy"),
    ]:
        assert member not in {m["id"] for m in before[slug]}
        assert_refused(remove(alice, slug, member), 404, "unknown-member")

    assert all_members(alice, bob) == before


# /operations/remove-member/unknown-member
# /operations/remove-member/removed
# /api/remove-member/unknown-member
def test_a_removed_member_cannot_be_removed_again(browser: Browser) -> None:
    alice, slug = alice_with_members(browser)
    jean = member_id(alice, slug, "Jean Gagnon")
    assert remove(alice, slug, jean).status_code == 204
    before = members(alice, slug)

    assert_refused(remove(alice, slug, jean), 404, "unknown-member")
    assert members(alice, slug) == before


# --- General


# /api/general/malformed
@pytest.mark.parametrize(
    "body",
    [
        {},
        {"name": "Marie Tremblay", "phone": "", "email": ""},
        {"name": None, "phone": "", "email": "", "confirmed": False},
        {"name": "Marie Tremblay", "phone": 5, "email": "", "confirmed": False},
        {"name": "Marie Tremblay", "phone": "", "email": "", "confirmed": "oui"},
    ],
)
def test_a_missing_or_mistyped_member_input_is_refused(
    browser: Browser, body: dict[str, Any]
) -> None:
    alice, slug = alice_with_association(browser)
    answer = alice.post(f"/api/associations/{slug}/members", json=body)
    assert answer.status_code == 422
    assert member_names(alice, slug) == []


# /api/general/malformed
@pytest.mark.parametrize("member", ["jean", "1.5", "1e3", "%20"])
def test_a_remove_with_an_id_not_an_integer_is_refused(
    browser: Browser, member: str
) -> None:
    alice, slug = alice_with_members(browser)
    before = members(alice, slug)
    answer = remove(alice, slug, member)
    assert answer.status_code == 422
    assert members(alice, slug) == before


# /api/general/json
def test_a_register_not_declared_as_json_is_refused(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    body = {"name": "Marie Tremblay", "phone": "", "email": "", "confirmed": False}
    answer = alice.post(
        f"/api/associations/{slug}/members",
        content=json.dumps(body),
        headers={"Content-Type": "text/plain"},
    )
    assert answer.status_code == 415
    assert member_names(alice, slug) == []


# /api/general/framing
# /api/general/nosniff
def test_member_answers_forbid_framing_and_sniffing(browser: Browser) -> None:
    alice, slug = alice_with_association(browser)
    answers = [
        show(alice, slug),
        show(alice, "inconnue"),
        show(browser(), slug),
        register(alice, slug, "Marie Tremblay"),
        register(alice, slug, "Marie Tremblay"),
        register(alice, slug, ""),
        remove(alice, slug, member_id(alice, slug, "Marie Tremblay")),
        remove(alice, slug, 0),
        remove(alice, "inconnue", 0),
        remove(browser(), slug, 0),
    ]
    for answer in answers:
        frame_options = answer.headers.get("x-frame-options", "").upper()
        policy = answer.headers.get("content-security-policy", "")
        assert frame_options == "DENY" or "frame-ancestors 'none'" in policy
        assert answer.headers.get("x-content-type-options") == "nosniff"


# /ui/page-association
@pytest.mark.parametrize("path", ["/associations/outils-partages", "/associations/x"])
def test_show_the_association_page(client: TestClient, path: str) -> None:
    answer = client.get(path)
    assert answer.status_code == 200
    assert answer.headers["content-type"].startswith("text/html")
    assert answer.text == INDEX_HTML
