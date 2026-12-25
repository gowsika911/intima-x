"""Add escalation timers, retry backoff metadata, and daily digest fields.

Revision ID: 0004_escalation_digest_backoff
Revises: 0003_pgvector_embeddings
"""
import sqlalchemy as sa
from alembic import op

revision = "0004_escalation_digest_backoff"
down_revision = "0003_pgvector_embeddings"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column("digest_enabled", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.add_column(
        "users",
        sa.Column(
            "escalation_delay_seconds", sa.Integer(), nullable=False, server_default="300"
        ),
    )
    op.add_column(
        "alerts",
        sa.Column("escalation_step", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column("alerts", sa.Column("next_escalation_at", sa.DateTime(), nullable=True))
    op.add_column(
        "alerts",
        sa.Column("retry_count", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column("alerts", sa.Column("next_retry_at", sa.DateTime(), nullable=True))
    op.add_column("alerts", sa.Column("digest_sent_at", sa.DateTime(), nullable=True))


def downgrade():
    op.drop_column("alerts", "digest_sent_at")
    op.drop_column("alerts", "next_retry_at")
    op.drop_column("alerts", "retry_count")
    op.drop_column("alerts", "next_escalation_at")
    op.drop_column("alerts", "escalation_step")
    op.drop_column("users", "escalation_delay_seconds")
    op.drop_column("users", "digest_enabled")
