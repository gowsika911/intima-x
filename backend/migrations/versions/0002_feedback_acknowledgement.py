"""Add user feedback and alert acknowledgement metadata.

Revision ID: 0002_feedback_acknowledgement
Revises: 0001_initial_schema
"""
import sqlalchemy as sa
from alembic import op

revision = "0002_feedback_acknowledgement"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("alerts", sa.Column("acknowledged_at", sa.DateTime(), nullable=True))
    op.create_table(
        "alert_feedback",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column(
            "alert_id",
            sa.Integer(),
            sa.ForeignKey("alerts.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "user_id",
            sa.String(64),
            sa.ForeignKey("users.user_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("predicted_urgency", sa.String(16), nullable=False),
        sa.Column("corrected_urgency", sa.String(16), nullable=False),
        sa.Column("comment", sa.String(500), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )
    op.create_index("ix_alert_feedback_user_id", "alert_feedback", ["user_id"])
    op.create_index("ix_alert_feedback_alert_id", "alert_feedback", ["alert_id"])


def downgrade():
    op.drop_index("ix_alert_feedback_alert_id", table_name="alert_feedback")
    op.drop_index("ix_alert_feedback_user_id", table_name="alert_feedback")
    op.drop_table("alert_feedback")
    op.drop_column("alerts", "acknowledged_at")
