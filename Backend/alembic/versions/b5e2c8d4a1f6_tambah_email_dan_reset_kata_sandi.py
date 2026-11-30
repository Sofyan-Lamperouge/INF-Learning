"""tambah email pengguna dan tabel reset_kata_sandi

Revision ID: b5e2c8d4a1f6
Revises: a7c1d5e9b3f2
Create Date: 2026-11-30 19:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'b5e2c8d4a1f6'
down_revision: Union[str, None] = 'a7c1d5e9b3f2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Email untuk lupa kata sandi. Nullable, jadi baris lama tidak terpengaruh.
    op.add_column('pengguna', sa.Column('email', sa.String(length=255), nullable=True))
    op.create_index('email', 'pengguna', ['email'], unique=True)

    op.create_table(
        'reset_kata_sandi',
        sa.Column('id', sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column('pengguna_id', sa.BigInteger(), nullable=False),
        sa.Column('token_hash', sa.String(length=64), nullable=False),
        sa.Column('kedaluwarsa_pada', sa.DateTime(), nullable=False),
        sa.Column('dibuat_pada', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['pengguna_id'], ['pengguna.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('token_hash'),
    )
    op.create_index(
        op.f('ix_reset_kata_sandi_pengguna_id'), 'reset_kata_sandi', ['pengguna_id'], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f('ix_reset_kata_sandi_pengguna_id'), table_name='reset_kata_sandi')
    op.drop_table('reset_kata_sandi')
    op.drop_index('email', table_name='pengguna')
    op.drop_column('pengguna', 'email')
