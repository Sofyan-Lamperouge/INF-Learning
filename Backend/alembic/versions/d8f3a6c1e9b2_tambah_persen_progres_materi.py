
"""Tambah persen pada progres materi.

Revision ID: d8f3a6c1e9b2
Revises: b5e2c8d4a1f6
"""

from alembic import op
import sqlalchemy as sa


revision = "d8f3a6c1e9b2"
down_revision = "b5e2c8d4a1f6"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Tambahkan kolom persentase progres.
    op.add_column(
        "progres_materi",
        sa.Column(
            "persen",
            sa.Float(),
            nullable=False,
            server_default="0",
        ),
    )

    # Sesuaikan data progres yang sudah ada.
    op.execute(
        """
        UPDATE progres_materi
        SET persen = CASE
            WHEN status = 'selesai' THEN 100
            WHEN status = 'dilihat' THEN 50
            ELSE 0
        END
        """
    )


def downgrade() -> None:
    op.drop_column("progres_materi", "persen")
