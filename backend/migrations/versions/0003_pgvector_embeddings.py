"""Enable pgvector and add embedding columns to alerts and alert_feedback.

Revision ID: 0003_pgvector_embeddings
Revises: 0002_feedback_acknowledgement
"""
import sqlalchemy as sa
from alembic import op
from pgvector.sqlalchemy import Vector

revision = "0003_pgvector_embeddings"
down_revision = "0002_feedback_acknowledgement"
branch_labels = None
depends_on = None


def upgrade():
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute("CREATE EXTENSION IF NOT EXISTS vector")
        op.add_column("alerts", sa.Column("embedding", Vector(384), nullable=True))
        op.add_column("alert_feedback", sa.Column("embedding", Vector(384), nullable=True))
        op.execute(
            "CREATE INDEX IF NOT EXISTS ix_alerts_embedding_hnsw "
            "ON alerts USING hnsw (embedding vector_cosine_ops)"
        )
        op.execute(
            "CREATE INDEX IF NOT EXISTS ix_alert_feedback_embedding_hnsw "
            "ON alert_feedback USING hnsw (embedding vector_cosine_ops)"
        )
    else:
        op.add_column("alerts", sa.Column("embedding", sa.JSON(), nullable=True))
        op.add_column("alert_feedback", sa.Column("embedding", sa.JSON(), nullable=True))


def downgrade():
    bind = op.get_bind()
    if bind.dialect.name == "postgresql":
        op.execute("DROP INDEX IF EXISTS ix_alert_feedback_embedding_hnsw")
        op.execute("DROP INDEX IF EXISTS ix_alerts_embedding_hnsw")
    op.drop_column("alert_feedback", "embedding")
    op.drop_column("alerts", "embedding")
