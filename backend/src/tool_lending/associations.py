"""Associations: their creation by a first manager, and the list of the
associations an account manages."""

import unicodedata
from collections.abc import Callable
from datetime import datetime
from typing import Any

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import Engine, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from tool_lending.accounts import ErrorAnswer, refused, signed_in_account
from tool_lending.database import Association, AssociationManager

MAX_NAME_LENGTH = 100


class CreateAssociationInput(BaseModel):
    name: str


class AssociationAnswer(BaseModel):
    name: str


class AssociationsAnswer(BaseModel):
    associations: list[AssociationAnswer]


# The characters of Unicode's White_Space property: those str.isspace()
# accepts, but the information separators U+001C to U+001F.
WHITESPACE = "".join(
    c for c in map(chr, range(0x3001)) if c.isspace() and not "\x1c" <= c <= "\x1f"
)

# Letters whose accent is part of the letter, with no decomposition.
BASE_LETTERS = str.maketrans("øłđħŧ", "oldht")


def name_key(name: str) -> str:
    """What two names equal ignoring case have in common."""
    return name.casefold()


def sort_key(name: str) -> str:
    """Alphabetical order ignoring case, each accented letter with its base
    letter."""
    decomposed = unicodedata.normalize("NFKD", name.casefold()).translate(BASE_LETTERS)
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def associations_router(engine: Engine, now: Callable[[], datetime]) -> APIRouter:
    router = APIRouter(prefix="/api")
    signed_out: dict[int | str, dict[str, Any]] = {401: {"model": ErrorAnswer}}

    @router.get(
        "/associations", response_model=AssociationsAnswer, responses=signed_out
    )
    def list_associations(request: Request) -> AssociationsAnswer | JSONResponse:
        with Session(engine) as session:
            account = signed_in_account(session, request, now())
            if account is None:
                return refused(401, "signed-out")
            names = session.scalars(
                select(Association.name)
                .join(
                    AssociationManager,
                    AssociationManager.association_id == Association.id,
                )
                .where(AssociationManager.account_id == account.id)
            ).all()
        return AssociationsAnswer(
            associations=[
                AssociationAnswer(name=name) for name in sorted(names, key=sort_key)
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
            association = Association(name=name, name_key=name_key(name))
            session.add(association)
            try:
                session.flush()
            except IntegrityError:
                session.rollback()
                return refused(409, "name-taken")
            session.add(
                AssociationManager(association_id=association.id, account_id=account.id)
            )
            session.commit()
        return AssociationAnswer(name=name)

    return router
