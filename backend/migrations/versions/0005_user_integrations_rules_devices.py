"""Add user device targets, per-user API keys, and custom keyword rules.

Revision ID: 0005_user_integrations_rules_devices
Revises: 0004_escalation_digest_backoff
"""
import sqlalchemy as sa
from alembic import op

revision = "0005_user_integrations_rules_devices"
down_revision = "0004_escalation_digest_backoff"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("users", sa.Column("phone_number", sa.String(32), nullable=True))
    op.add_column("users", sa.Column("fcm_token", sa.String(512), nullable=True))

    op.create_table(
        "user_api_keys",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "user_id",
            sa.String(64),
            sa.ForeignKey("users.user_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("name", sa.String(80), nullable=False),
        sa.Column("key_prefix", sa.String(16), nullable=False),
        sa.Column("key_hash", sa.String(64), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("revoked_at", sa.DateTime(), nullable=True),
    )
    op.create_index("ix_user_api_keys_user_id", "user_api_keys", ["user_id"])
    op.create_index("ix_user_api_keys_key_hash", "user_api_keys", ["key_hash"], unique=True)

    op.create_table(
        "user_rules",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "user_id",
            sa.String(64),
            sa.ForeignKey("users.user_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("keyword", sa.String(120), nullable=False),
        sa.Column("urgency", sa.String(16), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_user_rules_user_id", "user_rules", ["user_id"])


def downgrade():
    op.drop_index("ix_user_rules_user_id", table_name="user_rules")
    op.drop_table("user_rules")
    op.drop_index("ix_user_api_keys_key_hash", table_name="user_api_keys")
    op.drop_index("ix_user_api_keys_user_id", table_name="user_api_keys")
    op.drop_table("user_api_keys")
    op.drop_column("users", "fcm_token")
    op.drop_column("users", "phone_number")
