from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from typing import Any

from pgvector.sqlalchemy import Vector
from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    TypeDecorator,
    create_engine,
    func,
    select,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker
from sqlalchemy.pool import StaticPool

from .config import DEFAULT_QUIET_END, DEFAULT_QUIET_START, get_settings
from .crypto import decrypt_text, encrypt_text
from .embeddings import vector_cosine_similarity


class EmbeddingVector(TypeDecorator):
    """Store embeddings in pgvector on PostgreSQL and JSON on SQLite."""

    impl = JSON
    cache_ok = True

    def __init__(self, dimensions: int = 384) -> None:
        super().__init__()
        self.dimensions = dimensions

    def load_dialect_impl(self, dialect: Any) -> Any:
        if dialect.name == "postgresql":
            return dialect.type_descriptor(Vector(self.dimensions))
        return dialect.type_descriptor(JSON())

    def process_result_value(self, value: Any, dialect: Any) -> list[float] | None:
        if value is None:
            return None
        return [float(x) for x in value]


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    user_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    quiet_start: Mapped[str] = mapped_column(String(5), default=DEFAULT_QUIET_START)
    quiet_end: Mapped[str] = mapped_column(String(5), default=DEFAULT_QUIET_END)
    digest_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    escalation_delay_seconds: Mapped[int] = mapped_column(Integer, default=300)
    phone_number: Mapped[str | None] = mapped_column(String(32), nullable=True)
    fcm_token: Mapped[str | None] = mapped_column(String(512), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Alert(Base):
    __tablename__ = "alerts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.user_id", ondelete="CASCADE"), index=True
    )
    source: Mapped[str] = mapped_column(String(100))
    text: Mapped[str] = mapped_column(Text)
    fingerprint: Mapped[str] = mapped_column(String(64), index=True)
    urgency: Mapped[str] = mapped_column(String(16), index=True)
    matched_rule: Mapped[str | None] = mapped_column(String(120), nullable=True)
    needs_ml: Mapped[bool] = mapped_column(Boolean, default=False)
    status: Mapped[str] = mapped_column(String(20), index=True)
    duplicate_of: Mapped[int | None] = mapped_column(Integer, nullable=True)
    dedupe_kind: Mapped[str | None] = mapped_column(String(16), nullable=True)
    simulate_failures: Mapped[list[str]] = mapped_column(JSON, default=list)
    received_at: Mapped[datetime] = mapped_column(DateTime)
    delivered_via: Mapped[str | None] = mapped_column(String(20), nullable=True)
    acknowledged_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    escalation_step: Mapped[int] = mapped_column(Integer, default=0)
    next_escalation_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    retry_count: Mapped[int] = mapped_column(Integer, default=0)
    next_retry_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    digest_sent_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    embedding: Mapped[list[float] | None] = mapped_column(EmbeddingVector(384), nullable=True)


class DeliveryAttempt(Base):
    __tablename__ = "delivery_attempts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    alert_id: Mapped[int] = mapped_column(ForeignKey("alerts.id", ondelete="CASCADE"), index=True)
    channel: Mapped[str] = mapped_column(String(20))
    status: Mapped[str] = mapped_column(String(20))
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    attempted_at: Mapped[datetime] = mapped_column(DateTime)


class AlertFeedback(Base):
    __tablename__ = "alert_feedback"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    alert_id: Mapped[int] = mapped_column(ForeignKey("alerts.id", ondelete="CASCADE"), index=True)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.user_id", ondelete="CASCADE"), index=True
    )
    predicted_urgency: Mapped[str] = mapped_column(String(16))
    corrected_urgency: Mapped[str] = mapped_column(String(16))
    comment: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime)
    embedding: Mapped[list[float] | None] = mapped_column(EmbeddingVector(384), nullable=True)


class UserApiKey(Base):
    __tablename__ = "user_api_keys"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.user_id", ondelete="CASCADE"), index=True
    )
    label: Mapped[str] = mapped_column(String(80))
    key_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    key_prefix: Mapped[str] = mapped_column(String(16))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime)
    last_used_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class UserRule(Base):
    __tablename__ = "user_rules"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.user_id", ondelete="CASCADE"), index=True
    )
    keyword: Mapped[str] = mapped_column(String(100))
    urgency: Mapped[str] = mapped_column(String(16))
    created_at: Mapped[datetime] = mapped_column(DateTime)


def _alert_dict(
    row: Alert,
    latest_feedback: dict | None = None,
    encryption_key: str = "",
) -> dict:
    data = {
        column.name: getattr(row, column.name)
        for column in row.__table__.columns
        if column.name != "embedding"
    }
    if isinstance(data.get("text"), str):
        data["text"] = decrypt_text(data["text"], encryption_key)
    for key in (
        "received_at",
        "acknowledged_at",
        "next_escalation_at",
        "next_retry_at",
        "digest_sent_at",
    ):
        data[key] = data[key].isoformat() if data[key] else None
    data["simulate_failures"] = ",".join(data["simulate_failures"] or [])
    data["latest_feedback"] = latest_feedback
    return data


class Database:
    def __init__(
        self,
        url_or_path: str,
        create_schema: bool = False,
        encryption_key: str | None = None,
    ):
        self._encryption_key = (
            get_settings().data_encryption_key if encryption_key is None else encryption_key
        )
        if "://" not in url_or_path:
            path = Path(url_or_path)
            path.parent.mkdir(parents=True, exist_ok=True)
            url_or_path = f"sqlite:///{path.as_posix()}"
        elif url_or_path.startswith("postgres://"):
            url_or_path = "postgresql+psycopg://" + url_or_path[len("postgres://"):]
        elif url_or_path.startswith("postgresql://"):
            url_or_path = "postgresql+psycopg://" + url_or_path[len("postgresql://"):]
        options: dict[str, Any] = {"pool_pre_ping": True}
        if url_or_path.endswith(":memory:"):
            options.update(connect_args={"check_same_thread": False}, poolclass=StaticPool)
        elif url_or_path.startswith("sqlite"):
            options["connect_args"] = {"check_same_thread": False}
        self.engine = create_engine(url_or_path, **options)
        self.Session = sessionmaker(bind=self.engine, expire_on_commit=False)
        if create_schema:
            Base.metadata.create_all(self.engine)

    @contextmanager
    def _session(self):
        session = self.Session()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    @staticmethod
    def user_dict(user: User) -> dict:
        return {
            "user_id": user.user_id,
            "email": user.email,
            "quiet_start": user.quiet_start,
            "quiet_end": user.quiet_end,
            "digest_enabled": user.digest_enabled,
            "escalation_delay_seconds": user.escalation_delay_seconds,
            "phone_number": user.phone_number,
            "fcm_token": user.fcm_token,
            "is_active": user.is_active,
        }

    def create_user(self, user_id: str, email: str, password_hash: str) -> dict:
        with self._session() as session:
            user = User(user_id=user_id, email=email.lower(), password_hash=password_hash)
            session.add(user)
            session.flush()
            return self.user_dict(user)

    def find_user_by_email(self, email: str) -> User | None:
        with self._session() as session:
            return session.scalar(select(User).where(User.email == email.lower()))

    def find_user(self, user_id: str) -> User | None:
        with self._session() as session:
            return session.get(User, user_id)

    def get_user(self, user_id: str) -> dict:
        with self._session() as session:
            user = session.get(User, user_id)
            if user is None:
                user = User(user_id=user_id, email=f"{user_id}@legacy.invalid", password_hash="!")
                session.add(user)
                session.flush()
            return self.user_dict(user)

    def set_quiet_hours(self, user_id: str, start: str, end: str) -> dict:
        with self._session() as session:
            user = session.get(User, user_id)
            if user is None:
                user = User(user_id=user_id, email=f"{user_id}@legacy.invalid", password_hash="!")
                session.add(user)
            user.quiet_start = start
            user.quiet_end = end
            session.flush()
            return self.user_dict(user)

    def set_preferences(
        self,
        user_id: str,
        *,
        quiet_start: str,
        quiet_end: str,
        digest_enabled: bool,
        escalation_delay_seconds: int,
        phone_number: str | None = None,
        fcm_token: str | None = None,
    ) -> dict:
        with self._session() as session:
            user = session.get(User, user_id)
            if user is None:
                user = User(user_id=user_id, email=f"{user_id}@legacy.invalid", password_hash="!")
                session.add(user)
            user.quiet_start = quiet_start
            user.quiet_end = quiet_end
            user.digest_enabled = digest_enabled
            user.escalation_delay_seconds = escalation_delay_seconds
            if phone_number is not None:
                user.phone_number = phone_number.strip() or None
            if fcm_token is not None:
                user.fcm_token = fcm_token.strip() or None
            session.flush()
            return self.user_dict(user)

    def insert_alert(self, **fields: Any) -> int:
        if isinstance(fields.get("text"), str) and self._encryption_key:
            fields["text"] = encrypt_text(fields["text"], self._encryption_key)
        if isinstance(fields.get("simulate_failures"), str):
            fields["simulate_failures"] = [v for v in fields["simulate_failures"].split(",") if v]
        if isinstance(fields.get("needs_ml"), int):
            fields["needs_ml"] = bool(fields["needs_ml"])
        if isinstance(fields.get("received_at"), str):
            fields["received_at"] = datetime.fromisoformat(fields["received_at"])
        with self._session() as session:
            alert = Alert(**fields)
            session.add(alert)
            session.flush()
            return alert.id

    def update_alert(self, alert_id: int, **fields: Any) -> None:
        with self._session() as session:
            alert = session.get(Alert, alert_id)
            if alert:
                for key, value in fields.items():
                    setattr(alert, key, value)

    def get_alert(self, alert_id: int, user_id: str | None = None) -> dict | None:
        with self._session() as session:
            query = select(Alert).where(Alert.id == alert_id)
            if user_id is not None:
                query = query.where(Alert.user_id == user_id)
            alert = session.scalar(query)
            if alert is None:
                return None
            feedback = self._latest_feedback_for(session, alert.user_id, [alert.id])
            return _alert_dict(alert, feedback.get(alert.id), self._encryption_key)

    @staticmethod
    def _latest_feedback_for(
        session: Any, user_id: str, alert_ids: list[int]
    ) -> dict[int, dict]:
        if not alert_ids:
            return {}
        rows = session.scalars(
            select(AlertFeedback)
            .where(AlertFeedback.user_id == user_id, AlertFeedback.alert_id.in_(alert_ids))
            .order_by(AlertFeedback.created_at.desc(), AlertFeedback.id.desc())
        ).all()
        result: dict[int, dict] = {}
        for row in rows:
            if row.alert_id not in result:
                result[row.alert_id] = {
                    "id": row.id,
                    "corrected_urgency": row.corrected_urgency,
                    "comment": row.comment,
                    "created_at": row.created_at.isoformat(),
                }
        return result

    def recent_alerts(self, user_id: str, since_iso: str) -> list[dict]:
        since = datetime.fromisoformat(since_iso)
        with self._session() as session:
            rows = session.scalars(select(Alert).where(
                Alert.user_id == user_id, Alert.received_at >= since, Alert.status != "suppressed"
            ).order_by(Alert.id)).all()
            return [
                {
                    "id": row.id,
                    "text": decrypt_text(row.text, self._encryption_key),
                    "fingerprint": row.fingerprint,
                    "embedding": row.embedding,
                }
                for row in rows
            ]

    def find_semantic_duplicate(
        self,
        user_id: str,
        since_iso: str,
        query_embedding: list[float],
        threshold: float,
    ) -> tuple[int, float] | None:
        """Find nearest non-suppressed alert using pgvector on PostgreSQL or cosine in-memory."""
        since = datetime.fromisoformat(since_iso)
        with self._session() as session:
            if self.engine.dialect.name == "postgresql":
                distance = Alert.embedding.cosine_distance(query_embedding)
                row = session.execute(
                    select(Alert.id, (1.0 - distance).label("similarity"))
                    .where(
                        Alert.user_id == user_id,
                        Alert.received_at >= since,
                        Alert.status != "suppressed",
                        Alert.embedding.is_not(None),
                    )
                    .order_by(distance)
                    .limit(1)
                ).first()
                if row is not None and float(row.similarity) >= threshold:
                    return int(row.id), round(float(row.similarity), 3)
                return None

            rows = session.scalars(
                select(Alert)
                .where(
                    Alert.user_id == user_id,
                    Alert.received_at >= since,
                    Alert.status != "suppressed",
                    Alert.embedding.is_not(None),
                )
                .order_by(Alert.id)
            ).all()
            best: tuple[int, float] | None = None
            for alert in rows:
                if alert.embedding is None:
                    continue
                sim = vector_cosine_similarity(query_embedding, alert.embedding)
                if sim >= threshold and (best is None or sim > best[1]):
                    best = (alert.id, round(sim, 3))
            return best

    def held_alerts(self, user_id: str) -> list[dict]:
        with self._session() as session:
            rows = session.scalars(select(Alert).where(
                Alert.user_id == user_id, Alert.status == "held"
            ).order_by(Alert.id)).all()
            return [_alert_dict(row, encryption_key=self._encryption_key) for row in rows]

    def add_attempt(
        self, alert_id: int, channel: str, status: str, error: str | None, at: str
    ) -> None:
        with self._session() as session:
            session.add(DeliveryAttempt(
                alert_id=alert_id, channel=channel, status=status, error=error,
                attempted_at=datetime.fromisoformat(at),
            ))

    def attempts_for(self, alert_id: int, user_id: str | None = None) -> list[dict]:
        with self._session() as session:
            query = select(DeliveryAttempt).join(Alert).where(Alert.id == alert_id)
            if user_id is not None:
                query = query.where(Alert.user_id == user_id)
            rows = session.scalars(query.order_by(DeliveryAttempt.id)).all()
            return [{"channel": row.channel, "status": row.status, "error": row.error,
                     "attempted_at": row.attempted_at.isoformat()} for row in rows]

    def acknowledge_alert(self, alert_id: int, user_id: str, at: datetime) -> dict | None:
        with self._session() as session:
            alert = session.scalar(
                select(Alert).where(Alert.id == alert_id, Alert.user_id == user_id)
            )
            if alert is None:
                return None
            if alert.acknowledged_at is None:
                alert.acknowledged_at = at
            alert.next_escalation_at = None
            session.flush()
            return _alert_dict(alert, encryption_key=self._encryption_key)

    def due_escalations(self, now: datetime, user_id: str | None = None) -> list[dict]:
        with self._session() as session:
            query = select(Alert).where(
                Alert.acknowledged_at.is_(None),
                Alert.next_escalation_at.is_not(None),
                Alert.next_escalation_at <= now,
                Alert.status == "delivered",
            )
            if user_id is not None:
                query = query.where(Alert.user_id == user_id)
            rows = session.scalars(query.order_by(Alert.id)).all()
            return [_alert_dict(row, encryption_key=self._encryption_key) for row in rows]

    def due_retries(
        self, now: datetime, max_retries: int, user_id: str | None = None
    ) -> list[dict]:
        with self._session() as session:
            query = select(Alert).where(
                Alert.status == "failed",
                Alert.next_retry_at.is_not(None),
                Alert.next_retry_at <= now,
                Alert.retry_count < max_retries,
            )
            if user_id is not None:
                query = query.where(Alert.user_id == user_id)
            rows = session.scalars(query.order_by(Alert.id)).all()
            return [_alert_dict(row, encryption_key=self._encryption_key) for row in rows]

    def pending_digest_alerts(self, user_id: str) -> list[dict]:
        with self._session() as session:
            rows = session.scalars(
                select(Alert)
                .where(Alert.user_id == user_id, Alert.status == "digest_pending")
                .order_by(Alert.id)
            ).all()
            return [_alert_dict(row, encryption_key=self._encryption_key) for row in rows]

    def add_feedback(
        self,
        alert_id: int,
        user_id: str,
        predicted: str,
        corrected: str,
        comment: str | None,
        at: datetime,
        embedding: list[float] | None = None,
    ) -> dict:
        with self._session() as session:
            item = AlertFeedback(
                alert_id=alert_id,
                user_id=user_id,
                predicted_urgency=predicted,
                corrected_urgency=corrected,
                comment=comment,
                created_at=at,
                embedding=embedding,
            )
            session.add(item)
            session.flush()
            return {
                "id": item.id,
                "alert_id": item.alert_id,
                "predicted_urgency": item.predicted_urgency,
                "corrected_urgency": item.corrected_urgency,
                "comment": item.comment,
                "created_at": item.created_at.isoformat(),
            }

    def feedback_examples(self, user_id: str, limit: int = 30) -> list[dict]:
        with self._session() as session:
            rows = session.execute(
                select(Alert.text, AlertFeedback.corrected_urgency, AlertFeedback.embedding)
                .join(AlertFeedback, AlertFeedback.alert_id == Alert.id)
                .where(AlertFeedback.user_id == user_id)
                .order_by(AlertFeedback.created_at.desc())
                .limit(limit)
            ).all()
            return [
                {
                    "text": decrypt_text(text, self._encryption_key),
                    "corrected_urgency": urgency,
                    "embedding": embedding,
                }
                for text, urgency, embedding in rows
            ]

    def relevant_feedback(
        self,
        user_id: str,
        query_embedding: list[float] | None,
        limit: int = 3,
    ) -> list[dict]:
        """Retrieve top-k reviewed feedback examples via pgvector when available."""
        if query_embedding is not None and self.engine.dialect.name == "postgresql":
            with self._session() as session:
                distance = AlertFeedback.embedding.cosine_distance(query_embedding)
                rows = session.execute(
                    select(
                        Alert.text,
                        AlertFeedback.corrected_urgency,
                        (1.0 - distance).label("similarity"),
                    )
                    .join(AlertFeedback, AlertFeedback.alert_id == Alert.id)
                    .where(
                        AlertFeedback.user_id == user_id,
                        AlertFeedback.embedding.is_not(None),
                    )
                    .order_by(distance)
                    .limit(limit)
                ).all()
                if rows:
                    return [
                        {
                            "text": decrypt_text(text, self._encryption_key),
                            "corrected_urgency": urgency,
                            "similarity": round(float(similarity), 3),
                        }
                        for text, urgency, similarity in rows
                    ]
        return self.feedback_examples(user_id, limit=30)

    def metrics(self, user_id: str | None = None) -> dict:
        with self._session() as session:
            query = select(Alert.status, func.count(Alert.id)).group_by(Alert.status)
            attempts_query = select(func.count(DeliveryAttempt.id)).join(Alert).where(
                DeliveryAttempt.status == "delivered", DeliveryAttempt.channel != "push"
            )
            if user_id is not None:
                query = query.where(Alert.user_id == user_id)
                attempts_query = attempts_query.where(Alert.user_id == user_id)
            counts = {key: value for key, value in session.execute(query)}
            fallbacks = session.scalar(attempts_query) or 0
        total = sum(counts.values())
        delivered = counts.get("delivered", 0)
        failed = counts.get("failed", 0)
        noise = counts.get("suppressed", 0) + counts.get("held", 0)
        return {"total_alerts": total, "by_status": counts,
                "noise_reduction_pct": round(100 * noise / total, 1) if total else 0.0,
                "delivery_success_pct": round(100 * delivered / (delivered + failed), 1)
                if delivered + failed else None, "fallbacks_used": fallbacks}

    def list_alerts(self, user_id: str, urgency: str | None = None,
                    status: str | None = None, limit: int = 100) -> list[dict]:
        with self._session() as session:
            query = select(Alert).where(Alert.user_id == user_id)
            if urgency:
                query = query.where(Alert.urgency == urgency)
            if status:
                query = query.where(Alert.status == status)
            rows = session.scalars(
                query.order_by(Alert.received_at.desc(), Alert.id.desc()).limit(limit)
            ).all()
            feedback = self._latest_feedback_for(session, user_id, [row.id for row in rows])
            return [_alert_dict(row, feedback.get(row.id), self._encryption_key) for row in rows]

    def list_delivery_attempts(self, user_id: str, limit: int = 200) -> list[dict]:
        with self._session() as session:
            rows = session.execute(
                select(DeliveryAttempt, Alert).join(Alert, DeliveryAttempt.alert_id == Alert.id)
                .where(Alert.user_id == user_id)
                .order_by(DeliveryAttempt.attempted_at.desc(), DeliveryAttempt.id.desc())
                .limit(limit)
            ).all()
            return [
                {
                    "channel": attempt.channel,
                    "status": attempt.status,
                    "error": attempt.error,
                    "attempted_at": attempt.attempted_at.isoformat(),
                    "alert": _alert_dict(alert, encryption_key=self._encryption_key),
                }
                for attempt, alert in rows
            ]

    def list_api_keys(self, user_id: str) -> list[dict]:
        with self._session() as session:
            rows = session.scalars(
                select(UserApiKey)
                .where(UserApiKey.user_id == user_id, UserApiKey.is_active.is_(True))
                .order_by(UserApiKey.id.desc())
            ).all()
            return [
                {
                    "id": row.id,
                    "label": row.label,
                    "key_prefix": row.key_prefix,
                    "is_active": row.is_active,
                    "created_at": row.created_at.isoformat(),
                    "last_used_at": row.last_used_at.isoformat() if row.last_used_at else None,
                }
                for row in rows
            ]

    def create_api_key(
        self,
        user_id: str,
        label: str,
        key_hash: str,
        key_prefix: str,
        created_at: datetime,
    ) -> dict:
        with self._session() as session:
            row = UserApiKey(
                user_id=user_id,
                label=label,
                key_hash=key_hash,
                key_prefix=key_prefix,
                is_active=True,
                created_at=created_at,
            )
            session.add(row)
            session.flush()
            return {
                "id": row.id,
                "label": row.label,
                "key_prefix": row.key_prefix,
                "is_active": row.is_active,
                "created_at": row.created_at.isoformat(),
                "last_used_at": None,
            }

    def revoke_api_key(self, user_id: str, key_id: int) -> bool:
        with self._session() as session:
            row = session.scalar(
                select(UserApiKey).where(
                    UserApiKey.id == key_id,
                    UserApiKey.user_id == user_id,
                    UserApiKey.is_active.is_(True),
                )
            )
            if row is None:
                return False
            row.is_active = False
            return True

    def authenticate_api_key(self, key_hash: str, used_at: datetime) -> str | None:
        with self._session() as session:
            row = session.scalar(
                select(UserApiKey).where(
                    UserApiKey.key_hash == key_hash,
                    UserApiKey.is_active.is_(True),
                )
            )
            if row is None:
                return None
            row.last_used_at = used_at
            return row.user_id

    def list_rules(self, user_id: str) -> list[dict]:
        with self._session() as session:
            rows = session.scalars(
                select(UserRule)
                .where(UserRule.user_id == user_id)
                .order_by(UserRule.id.desc())
            ).all()
            return [
                {
                    "id": row.id,
                    "keyword": row.keyword,
                    "urgency": row.urgency,
                    "created_at": row.created_at.isoformat(),
                }
                for row in rows
            ]

    def create_rule(
        self,
        user_id: str,
        keyword: str,
        urgency: str,
        created_at: datetime,
    ) -> dict:
        with self._session() as session:
            row = UserRule(
                user_id=user_id,
                keyword=keyword.strip(),
                urgency=urgency,
                created_at=created_at,
            )
            session.add(row)
            session.flush()
            return {
                "id": row.id,
                "keyword": row.keyword,
                "urgency": row.urgency,
                "created_at": row.created_at.isoformat(),
            }

    def delete_rule(self, user_id: str, rule_id: int) -> bool:
        with self._session() as session:
            row = session.scalar(
                select(UserRule).where(
                    UserRule.id == rule_id,
                    UserRule.user_id == user_id,
                )
            )
            if row is None:
                return False
            session.delete(row)
            return True
