"""Association slugs, and the members of the associations.

Revision ID: 0004
Revises: 0003

The stored associations get their slugs here. The functions below are
copies, frozen with this migration, of those the app used when it was
written.
"""

import re
import unicodedata

import sqlalchemy as sa
from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None

BASE_LETTERS = str.maketrans("øłđħŧƀɨƶɍʉɇɉƚȼ", "oldhtbizruejlc")
OTHERS = re.compile(r"[^a-z0-9]+")


def sort_key(name: str) -> str:
    decomposed = unicodedata.normalize("NFKD", name.casefold()).translate(BASE_LETTERS)
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def without_diacritics(text: str) -> str:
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
    slug = OTHERS.sub("-", letters).strip("-")[:60].rstrip("-")
    return slug or "association"


def new_slug(name: str, taken: set[str]) -> str:
    base = base_slug(name)
    slug, number = base, 2
    while slug in taken:
        slug, number = f"{base}-{number}", number + 1
    return slug


def upgrade() -> None:
    op.add_column("association", sa.Column("slug", sa.String(70), nullable=True))
    connection = op.get_bind()
    rows = connection.execute(sa.text("SELECT id, name FROM association")).all()
    taken: set[str] = set()
    for association_id, name in sorted(rows, key=lambda row: sort_key(row[1])):
        slug = new_slug(name, taken)
        taken.add(slug)
        connection.execute(
            sa.text("UPDATE association SET slug = :slug WHERE id = :id"),
            {"slug": slug, "id": association_id},
        )
    with op.batch_alter_table("association") as batch:
        batch.alter_column("slug", existing_type=sa.String(70), nullable=False)
        batch.create_unique_constraint("uq_association_slug", ["slug"])

    op.create_table(
        "member",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "association_id",
            sa.Integer(),
            sa.ForeignKey("association.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("phone", sa.String(30), nullable=True),
        sa.Column("email", sa.String(254), nullable=True),
    )
