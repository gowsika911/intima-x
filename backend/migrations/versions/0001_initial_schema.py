import sqlalchemy as sa
from alembic import op

revision='0001_initial_schema'
down_revision=None
branch_labels=None
depends_on=None
def upgrade():
    op.create_table(
        "users",
        sa.Column("user_id", sa.String(64), primary_key=True),
        sa.Column("email", sa.String(320), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("quiet_start", sa.String(5), nullable=False, server_default="22:00"),
        sa.Column("quiet_end", sa.String(5), nullable=False, server_default="07:00"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_table(
        "alerts",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "user_id",
            sa.String(64),
            sa.ForeignKey("users.user_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("source", sa.String(100), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("fingerprint", sa.String(64), nullable=False),
        sa.Column("urgency", sa.String(16), nullable=False),
        sa.Column("matched_rule", sa.String(120)),
        sa.Column("needs_ml", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("duplicate_of", sa.Integer()),
        sa.Column("dedupe_kind", sa.String(16)),
        sa.Column("simulate_failures", sa.JSON(), nullable=False),
        sa.Column("received_at", sa.DateTime(), nullable=False),
        sa.Column("delivered_via", sa.String(20)),
    )
    for f in ["user_id", "fingerprint", "urgency", "status"]:
        op.create_index("ix_alerts_" + f, "alerts", [f])
    op.create_table(
        "delivery_attempts",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "alert_id",
            sa.Integer(),
            sa.ForeignKey("alerts.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("channel", sa.String(20), nullable=False),
        sa.Column("status", sa.String(20), nullable=False),
        sa.Column("error", sa.Text()),
        sa.Column("attempted_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_delivery_attempts_alert_id", "delivery_attempts", ["alert_id"])


def downgrade():
    op.drop_index("ix_delivery_attempts_alert_id", table_name="delivery_attempts")
    op.drop_table("delivery_attempts")
    for f in ["status", "urgency", "fingerprint", "user_id"]:
        op.drop_index("ix_alerts_" + f, table_name="alerts")
    op.drop_table("alerts")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_table("users")
