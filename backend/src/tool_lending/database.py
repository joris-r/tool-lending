from datetime import datetime
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import DateTime, Engine, ForeignKey, String, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

MIGRATIONS = Path(__file__).parent / "migrations"


class Base(DeclarativeBase):
    pass


class Greeting(Base):
    """One welcome text per language."""

    __tablename__ = "greeting"

    language: Mapped[str] = mapped_column(String(2), primary_key=True)
    text: Mapped[str]


class Account(Base):
    """Someone who signed up; `login` in lower case."""

    __tablename__ = "account"

    id: Mapped[int] = mapped_column(primary_key=True)
    login: Mapped[str] = mapped_column(String(32), unique=True)
    password_hash: Mapped[str]
    failures: Mapped[int] = mapped_column(default=0)
    # Times are naive UTC.
    locked_until: Mapped[datetime | None] = mapped_column(DateTime())


class SignInSession(Base):
    """A sign-in held by one browser, known by the hash of its token."""

    __tablename__ = "session"

    id: Mapped[int] = mapped_column(primary_key=True)
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)
    account_id: Mapped[int] = mapped_column(
        ForeignKey("account.id", ondelete="CASCADE"), index=True
    )
    started: Mapped[datetime] = mapped_column(DateTime())


class Association(Base):
    """A neighbourhood association; `name_key` is its name case folded,
    unique."""

    __tablename__ = "association"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    name_key: Mapped[str] = mapped_column(unique=True)
    slug: Mapped[str] = mapped_column(String(70), unique=True)


class AssociationManager(Base):
    """An account that manages an association."""

    __tablename__ = "association_manager"

    association_id: Mapped[int] = mapped_column(
        ForeignKey("association.id", ondelete="CASCADE"), primary_key=True
    )
    account_id: Mapped[int] = mapped_column(
        ForeignKey("account.id", ondelete="CASCADE"), primary_key=True, index=True
    )


class Member(Base):
    """Someone who borrows the tools of an association; a record, not an
    account."""

    __tablename__ = "member"

    id: Mapped[int] = mapped_column(primary_key=True)
    association_id: Mapped[int] = mapped_column(
        ForeignKey("association.id", ondelete="CASCADE"), index=True
    )
    name: Mapped[str] = mapped_column(String(100))
    phone: Mapped[str | None] = mapped_column(String(30))
    email: Mapped[str | None] = mapped_column(String(254))


def connect(database_path: Path) -> Engine:
    return create_engine(f"sqlite:///{database_path}")


def migrate(engine: Engine) -> None:
    """Apply the pending migrations."""
    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS))
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
