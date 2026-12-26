"""Align user_api_keys columns with UserApiKey ORM model.

Revision ID: 0006_align_user_api_keys
Revises: 0005_integrations_rules_devices
"""
import sqlalchemy as sa
from alembic import op

revision = "0006_align_user_api_keys"
down_revision = "0005_integrations_rules_devices"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    cols = {col["name"] for col in inspector.get_columns("user_api_keys")}

    if "label" not in cols:
        op.add_column(
            "user_api_keys",
            sa.Column("label", sa.String(80), nullable=False, server_default="API Key"),
        )
        if "name" in cols:
            op.execute("UPDATE user_api_keys SET label = name WHERE name IS NOT NULL")

    if "is_active" not in cols:
        op.add_column(
            "user_api_keys",
            sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        )
        if "revoked_at" in cols:
            op.execute("UPDATE user_api_keys SET is_active = (revoked_at IS NULL)")

    if "name" in cols:
        op.alter_column("user_api_keys", "name", existing_type=sa.String(100), nullable=True)

    if "last_used_at" not in cols:
        op.add_column(
            "user_api_keys",
            sa.Column("last_used_at", sa.DateTime(), nullable=True),
        )


def downgrade():
    pass
