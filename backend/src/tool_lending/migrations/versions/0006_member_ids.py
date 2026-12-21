"""Member ids: the database never gives a member the id of a removed one.

Revision ID: 0006
Revises: 0005

The stored members keep the ids they have, which are already unique; the
table is rebuilt with AUTOINCREMENT.
"""

from alembic import op

revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table(
        "member", recreate="always", table_kwargs={"sqlite_autoincrement": True}
    ):
        pass
