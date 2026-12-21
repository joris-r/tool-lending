"""Associations: their creation by a first manager, the list of the
associations an account manages, and their members."""

import re
import threading
import unicodedata
from collections.abc import Callable
from datetime import datetime
from typing import Any

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, Response
from pydantic import BaseModel
from sqlalchemy import Engine, select
from sqlalchemy.orm import Session

from tool_lending.accounts import ErrorAnswer, refused, signed_in_account
from tool_lending.database import Association, AssociationManager, Member

MAX_NAME_LENGTH = 100
MAX_MEMBER_NAME_LENGTH = 100
MAX_PHONE_LENGTH = 30
MAX_EMAIL_LENGTH = 254
MAX_BASE_SLUG_LENGTH = 60
# The range of SQLite's integers: no member has an id outside it.
MIN_MEMBER_ID = -(2**63)
MAX_MEMBER_ID = 2**63 - 1


class CreateAssociationInput(BaseModel):
    name: str


class AssociationAnswer(BaseModel):
    name: str
    slug: str


class RegisterMemberInput(BaseModel):
    name: str
    phone: str
    email: str
    confirmed: bool


class MemberAnswer(BaseModel):
    id: int
    name: str
    phone: str | None
    email: str | None


class ShowAssociationAnswer(BaseModel):
    name: str
    slug: str
    members: list[MemberAnswer]


class AssociationsAnswer(BaseModel):
    associations: list[AssociationAnswer]


# The characters of Unicode's White_Space property: those str.isspace()
# accepts, but the information separators U+001C to U+001F.
WHITESPACE = "".join(
    c for c in map(chr, range(0x3001)) if c.isspace() and not "\x1c" <= c <= "\x1f"
)

# Letters whose accent is part of the letter, with no decomposition.
BASE_LETTERS = str.maketrans("øłđħŧƀɨƶɍʉɇɉƚȼ", "oldhtbizruejlc")


OTHER_CHARACTERS = re.compile(r"[^a-z0-9]+")


def name_key(name: str) -> str:
    """What two names equal ignoring case have in common."""
    return name.casefold()


def sort_key(name: str) -> str:
    """Alphabetical order ignoring case, each accented letter with its base
    letter."""
    decomposed = unicodedata.normalize("NFKD", name.casefold()).translate(BASE_LETTERS)
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def without_diacritics(text: str) -> str:
    """Each letter with a diacritic as its base letter; a mark on another
    character, and compatibility characters such as full-width digits, are
    kept as they are."""
    decomposed = unicodedata.normalize("NFD", text).translate(BASE_LETTERS)
    kept: list[str] = []
    on_letter = False
    for c in decomposed:
        if unicodedata.combining(c):
            if not on_letter:
                kept.append(c)
            continue
        on_letter = unicodedata.category(c).startswith("L")
        kept.append(c)
    return "".join(kept)


def base_slug(name: str) -> str:
    letters = without_diacritics(name.lower())
    slug = OTHER_CHARACTERS.sub("-", letters).strip("-")
    slug = slug[:MAX_BASE_SLUG_LENGTH].rstrip("-")
    return slug or "association"


def new_slug(session: Session, name: str) -> str:
    base = base_slug(name)
    taken = set(
        session.scalars(
            select(Association.slug).where(
                (Association.slug == base) | Association.slug.startswith(f"{base}-")
            )
        )
    )
    slug, number = base, 2
    while slug in taken:
        slug, number = f"{base}-{number}", number + 1
    return slug


def is_email(email: str) -> bool:
    return (
        3 <= len(email) <= MAX_EMAIL_LENGTH
        and not any(c in WHITESPACE for c in email)
        and email.count("@") == 1
        and not email.startswith("@")
        and not email.endswith("@")
    )


def managed_association(
    session: Session, slug: str, account_id: int
) -> Association | None:
    return session.scalars(
        select(Association)
        .join(
            AssociationManager,
            AssociationManager.association_id == Association.id,
        )
        .where(Association.slug == slug, AssociationManager.account_id == account_id)
    ).one_or_none()


def members_of(session: Session, association: Association) -> list[Member]:
    found = session.scalars(
        select(Member).where(Member.association_id == association.id)
    ).all()
    return sorted(found, key=lambda member: sort_key(member.name))


def member_answer(member: Member) -> MemberAnswer:
    return MemberAnswer(
        id=member.id, name=member.name, phone=member.phone, email=member.email
    )


def associations_router(engine: Engine, now: Callable[[], datetime]) -> APIRouter:
    router = APIRouter(prefix="/api")
    signed_out: dict[int | str, dict[str, Any]] = {401: {"model": ErrorAnswer}}
    not_found: dict[int | str, dict[str, Any]] = {404: {"model": ErrorAnswer}}
    # Makes each operation that reads then writes atomic: the app runs in
    # one process.
    writes = threading.Lock()

    @router.get(
        "/associations", response_model=AssociationsAnswer, responses=signed_out
    )
    def list_associations(request: Request) -> AssociationsAnswer | JSONResponse:
        with Session(engine) as session:
            account = signed_in_account(session, request, now())
            if account is None:
                return refused(401, "signed-out")
            associations = session.scalars(
                select(Association)
                .join(
                    AssociationManager,
                    AssociationManager.association_id == Association.id,
                )
                .where(AssociationManager.account_id == account.id)
            ).all()
            return AssociationsAnswer(
                associations=[
                    AssociationAnswer(name=association.name, slug=association.slug)
                    for association in sorted(
                        associations, key=lambda association: sort_key(association.name)
                    )
                ]
            )

    @router.post(
        "/associations",
        status_code=201,
        response_model=AssociationAnswer,
        responses={
            **signed_out,
            409: {"model": ErrorAnswer},
            422: {"model": ErrorAnswer},
        },
    )
    def create_association(
        body: CreateAssociationInput, request: Request
    ) -> AssociationAnswer | JSONResponse:
        # len() counts characters.
        name = body.name.strip(WHITESPACE)
        with Session(engine) as session:
            account = signed_in_account(session, request, now())
            if account is None:
                return refused(401, "signed-out")
            if not 1 <= len(name) <= MAX_NAME_LENGTH:
                return refused(422, "invalid-name")
            key = name_key(name)
            taken = select(Association.id).where(Association.name_key == key)
            with writes:
                if session.scalars(taken).first() is not None:
                    return refused(409, "name-taken")
                slug = new_slug(session, name)
                association = Association(name=name, name_key=key, slug=slug)
                session.add(association)
                session.flush()
                session.add(
                    AssociationManager(
                        association_id=association.id, account_id=account.id
                    )
                )
                session.commit()
        return AssociationAnswer(name=name, slug=slug)

    @router.get(
        "/associations/{slug}",
        response_model=ShowAssociationAnswer,
        responses={**signed_out, **not_found},
    )
    def show_association(
        slug: str, request: Request
    ) -> ShowAssociationAnswer | JSONResponse:
        with Session(engine) as session:
            account = signed_in_account(session, request, now())
            if account is None:
                return refused(401, "signed-out")
            association = managed_association(session, slug, account.id)
            if association is None:
                return refused(404, "not-found")
            return ShowAssociationAnswer(
                name=association.name,
                slug=association.slug,
                members=[
                    member_answer(member) for member in members_of(session, association)
                ],
            )

    @router.post(
        "/associations/{slug}/members",
        status_code=201,
        response_model=MemberAnswer,
        responses={
            **signed_out,
            **not_found,
            409: {"model": ErrorAnswer},
            422: {"model": ErrorAnswer},
        },
    )
    def register_member(
        slug: str, body: RegisterMemberInput, request: Request
    ) -> MemberAnswer | JSONResponse:
        name = body.name.strip(WHITESPACE)
        phone = body.phone.strip(WHITESPACE)
        email = body.email.strip(WHITESPACE)
        with Session(engine) as session:
            account = signed_in_account(session, request, now())
            if account is None:
                return refused(401, "signed-out")
            association = managed_association(session, slug, account.id)
            if association is None:
                return refused(404, "not-found")
            if not 1 <= len(name) <= MAX_MEMBER_NAME_LENGTH:
                return refused(422, "invalid-name")
            if len(phone) > MAX_PHONE_LENGTH:
                return refused(422, "invalid-phone")
            if email and not is_email(email):
                return refused(422, "invalid-email")
            with writes:
                if not body.confirmed and any(
                    name_key(member.name) == name_key(name)
                    for member in members_of(session, association)
                ):
                    return refused(409, "namesake")
                member = Member(
                    association_id=association.id,
                    name=name,
                    phone=phone or None,
                    email=email or None,
                )
                session.add(member)
                session.commit()
                return member_answer(member)

    @router.delete(
        "/associations/{slug}/members/{member_id}",
        status_code=204,
        response_class=Response,
        responses={**signed_out, **not_found},
    )
    def remove_member(slug: str, member_id: int, request: Request) -> Response:
        with Session(engine) as session:
            account = signed_in_account(session, request, now())
            if account is None:
                return refused(401, "signed-out")
            association = managed_association(session, slug, account.id)
            if association is None:
                return refused(404, "not-found")
            member = None
            if MIN_MEMBER_ID <= member_id <= MAX_MEMBER_ID:
                member = session.scalars(
                    select(Member).where(
                        Member.id == member_id,
                        Member.association_id == association.id,
                    )
                ).one_or_none()
            if member is None:
                return refused(404, "unknown-member")
            session.delete(member)
            session.commit()
        return Response(status_code=204)

    return router
