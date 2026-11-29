from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, String, create_engine
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

MIGRATIONS = Path(__file__).parent / "migrations"


class Base(DeclarativeBase):
    pass


class Greeting(Base):
    """One welcome text per language."""

    __tablename__ = "greeting"

    language: Mapped[str] = mapped_column(String(2), primary_key=True)
    text: Mapped[str]


def connect(database_path: Path) -> Engine:
    return create_engine(f"sqlite:///{database_path}")


def migrate(engine: Engine) -> None:
    """Apply the pending migrations."""
    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS))
    with engine.begin() as connection:
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
