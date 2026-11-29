"""Greeting, with its initial welcome texts.

Revision ID: 0001
Revises:
"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    greeting = op.create_table(
        "greeting",
        sa.Column("language", sa.String(2), primary_key=True),
        sa.Column("text", sa.String(), nullable=False),
    )
    op.bulk_insert(
        greeting,
        [
            {
                "language": "fr",
                "text": "Ce service permet aux associations de quartier de "
                "gérer le prêt d'outils entre leurs membres.",
            },
            {
                "language": "en",
                "text": "This service lets neighbourhood associations manage "
                "tool lending among their members.",
            },
        ],
    )
