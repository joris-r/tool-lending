from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, Request, Response
from fastapi.responses import PlainTextResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session
from starlette.exceptions import HTTPException
from starlette.types import Scope

from tool_lending.accounts import accounts_router
from tool_lending.associations import associations_router
from tool_lending.database import Greeting, connect, migrate

type Language = Literal["fr", "en"]

SECURITY_HEADERS = {
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
}


class GreetingAnswer(BaseModel):
    text: str


def is_json(content_type: str | None) -> bool:
    media_type = (content_type or "").split(";")[0].strip().lower()
    return media_type == "application/json"


class Frontend(StaticFiles):
    """The frontend's build: its files, and its index page for any other
    path outside the API, where the frontend's router takes over."""

    async def get_response(self, path: str, scope: Scope) -> Response:
        try:
            return await super().get_response(path, scope)
        except HTTPException as error:
            if error.status_code != 404 or path.split("/")[0] == "api":
                raise
            return await super().get_response("index.html", scope)


def utc_now() -> datetime:
    return datetime.now(UTC)


def create_app(
    database_path: Path,
    frontend_dir: Path,
    now: Callable[[], datetime] = utc_now,
) -> FastAPI:
    """Build the app on the SQLite file at `database_path`, serving the
    frontend's build from `frontend_dir`, telling the time by `now`."""
    engine = connect(database_path)

    @asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        migrate(engine)
        yield

    app = FastAPI(
        title="Tool Lending",
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )

    @app.middleware("http")
    async def json_bodies_only(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        if (
            request.method == "POST"
            and request.url.path.startswith("/api/")
            and not is_json(request.headers.get("content-type"))
        ):
            return PlainTextResponse("Unsupported Media Type", status_code=415)
        return await call_next(request)

    # Added last, so it wraps every other answer.
    @app.middleware("http")
    async def security_headers(
        request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        response = await call_next(request)
        response.headers.update(SECURITY_HEADERS)
        return response

    # An unhandled error is answered outside the middleware above.
    @app.exception_handler(Exception)
    async def server_error(_: Request, __: Exception) -> Response:
        return PlainTextResponse(
            "Internal Server Error", status_code=500, headers=SECURITY_HEADERS
        )

    @app.get("/api/greeting")
    def get_greeting(language: Language) -> GreetingAnswer:
        with Session(engine) as session:
            text = session.scalars(
                select(Greeting.text).where(Greeting.language == language)
            ).one()
        return GreetingAnswer(text=text)

    app.include_router(accounts_router(engine, now))
    app.include_router(associations_router(engine, now))
    app.mount("/", Frontend(directory=frontend_dir, html=True), name="frontend")
    return app
