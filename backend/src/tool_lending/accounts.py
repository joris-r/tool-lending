"""Accounts: sign-up, sign-in, sign-out, and the sessions that act as them."""

import hashlib
import os
import secrets
from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from typing import Annotated

from argon2 import PasswordHasher, profiles
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import APIRouter, Request, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from sqlalchemy import Engine, case, delete, or_, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from tool_lending.database import Account, SignInSession

SESSION_COOKIE = "session"
SESSION_LIFETIME = timedelta(days=30)
MAX_FAILURES = 10
LOCK_DURATION = timedelta(minutes=15)

type Login = Annotated[str, Field(pattern=r"^[A-Za-z0-9._-]{3,32}$")]
type Password = Annotated[str, Field(min_length=8, max_length=256)]


class SignUpInput(BaseModel):
    login: Login
    password: Password


class SignInInput(BaseModel):
    login: str
    password: str


class AccountAnswer(BaseModel):
    login: str | None


class ErrorAnswer(BaseModel):
    error: str


def password_hasher() -> PasswordHasher:
    """Argon2id with argon2-cffi's defaults, or its cheapest parameters
    when FAST_PASSWORD_HASH is 1, for the tests only."""
    if os.environ.get("FAST_PASSWORD_HASH") == "1":
        return PasswordHasher.from_parameters(profiles.CHEAPEST)
    return PasswordHasher()


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def refused(status: int, error: str) -> JSONResponse:
    return JSONResponse({"error": error}, status_code=status)


def stored_time(time: datetime) -> datetime:
    """`time` as naive UTC, the form stored."""
    return time.astimezone(UTC).replace(tzinfo=None)


def signed_in_account(
    session: Session, request: Request, now: datetime
) -> Account | None:
    """The account of the request's session, when it is stored and active
    at `now`."""
    token = request.cookies.get(SESSION_COOKIE)
    if not token:
        return None
    return session.scalars(
        select(Account)
        .join(SignInSession, SignInSession.account_id == Account.id)
        .where(
            SignInSession.token_hash == token_hash(token),
            SignInSession.started > stored_time(now) - SESSION_LIFETIME,
        )
    ).one_or_none()


def accounts_router(engine: Engine, now: Callable[[], datetime]) -> APIRouter:
    router = APIRouter(prefix="/api")
    hasher = password_hasher()

    def utc_now() -> datetime:
        return stored_time(now())

    def start_session(session: Session, account: Account, response: Response) -> None:
        token = secrets.token_urlsafe(32)
        started = utc_now()
        session.execute(
            delete(SignInSession).where(
                SignInSession.started <= started - SESSION_LIFETIME
            )
        )
        session.add(
            SignInSession(
                token_hash=token_hash(token), account_id=account.id, started=started
            )
        )
        response.set_cookie(
            SESSION_COOKIE,
            token,
            max_age=int(SESSION_LIFETIME.total_seconds()),
            path="/",
            secure=True,
            httponly=True,
            samesite="strict",
        )

    @router.get("/account")
    def get_account(request: Request) -> AccountAnswer:
        with Session(engine) as session:
            account = signed_in_account(session, request, now())
            return AccountAnswer(login=account.login if account else None)

    @router.post(
        "/signup",
        status_code=201,
        response_model=AccountAnswer,
        responses={409: {"model": ErrorAnswer}},
    )
    def sign_up(body: SignUpInput, response: Response) -> AccountAnswer | JSONResponse:
        login = body.login.lower()
        password_hash = hasher.hash(body.password)
        with Session(engine) as session:
            account = Account(login=login, password_hash=password_hash, failures=0)
            session.add(account)
            try:
                session.flush()
            except IntegrityError:
                session.rollback()
                return refused(409, "login-taken")
            start_session(session, account, response)
            session.commit()
        return AccountAnswer(login=login)

    @router.post(
        "/signin",
        response_model=AccountAnswer,
        responses={401: {"model": ErrorAnswer}, 429: {"model": ErrorAnswer}},
    )
    def sign_in(body: SignInInput, response: Response) -> AccountAnswer | JSONResponse:
        with Session(engine) as session:
            account = session.scalars(
                select(Account).where(Account.login == body.login.lower())
            ).one_or_none()
            if account is None:
                return refused(401, "wrong-credentials")
            # Rechecked by each update below, for requests run concurrently.
            not_locked = or_(
                Account.locked_until.is_(None), Account.locked_until <= utc_now()
            )
            if account.locked_until is not None and account.locked_until > utc_now():
                return refused(429, "locked")
            try:
                hasher.verify(account.password_hash, body.password)
            except VerificationError, InvalidHashError:
                # One statement, so that concurrent failures each count.
                reaches_limit = Account.failures + 1 >= MAX_FAILURES
                failed = session.execute(
                    update(Account)
                    .where(Account.id == account.id, not_locked)
                    .values(
                        failures=case((reaches_limit, 0), else_=Account.failures + 1),
                        locked_until=case(
                            (reaches_limit, utc_now() + LOCK_DURATION),
                            else_=Account.locked_until,
                        ),
                    )
                    .returning(Account.id)
                    .execution_options(synchronize_session=False)
                ).first()
                session.commit()
                if failed is None:
                    return refused(429, "locked")
                return refused(401, "wrong-credentials")
            succeeded = session.execute(
                update(Account)
                .where(Account.id == account.id, not_locked)
                .values(failures=0)
                .returning(Account.id)
                .execution_options(synchronize_session=False)
            ).first()
            if succeeded is None:
                session.rollback()
                return refused(429, "locked")
            start_session(session, account, response)
            session.commit()
            return AccountAnswer(login=account.login)

    @router.post("/signout", status_code=204)
    def sign_out(request: Request, response: Response) -> None:
        token = request.cookies.get(SESSION_COOKIE)
        if token:
            with Session(engine) as session:
                session.execute(
                    delete(SignInSession).where(
                        SignInSession.token_hash == token_hash(token)
                    )
                )
                session.commit()
        response.delete_cookie(
            SESSION_COOKIE, path="/", secure=True, httponly=True, samesite="strict"
        )

    return router
