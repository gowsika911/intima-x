from contextlib import contextmanager
from datetime import datetime
from pathlib import Path
from typing import Any
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text, create_engine, func, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker
from sqlalchemy.pool import StaticPool
from .config import DEFAULT_QUIET_END, DEFAULT_QUIET_START

class Base(DeclarativeBase): pass

class User(Base):
    __tablename__ = "users"
    user_id: Mapped[str] = mapped_column(String(64), primary_key=True)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    quiet_start: Mapped[str] = mapped_column(String(5), default=DEFAULT_QUIET_START)
    quiet_end: Mapped[str] = mapped_column(String(5), default=DEFAULT_QUIET_END)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

class Alert(Base):
    __tablename__ = "alerts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.user_id", ondelete="CASCADE"), index=True)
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

class DeliveryAttempt(Base):
    __tablename__ = "delivery_attempts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    alert_id: Mapped[int] = mapped_column(ForeignKey("alerts.id", ondelete="CASCADE"), index=True)
    channel: Mapped[str] = mapped_column(String(20))
    status: Mapped[str] = mapped_column(String(20))
    error: Mapped[str | None] = mapped_column(Text, nullable=True)
    attempted_at: Mapped[datetime] = mapped_column(DateTime)

def _alert_dict(row: Alert) -> dict:
    d = {c.name: getattr(row,c.name) for c in row.__table__.columns}
    d["received_at"] = d["received_at"].isoformat() if d["received_at"] else None
    d["simulate_failures"] = ",".join(d["simulate_failures"] or [])
    return d

class Database:
    def __init__(self, url_or_path: str, create_schema: bool=False):
        if "://" not in url_or_path:
            path=Path(url_or_path); path.parent.mkdir(parents=True,exist_ok=True)
            url_or_path=f"sqlite:///{path.as_posix()}"
        opts: dict[str,Any]={"pool_pre_ping":True}
        if url_or_path.endswith(":memory:"):
            opts.update(connect_args={"check_same_thread":False},poolclass=StaticPool)
        elif url_or_path.startswith("sqlite"):
            opts["connect_args"]={"check_same_thread":False}
        self.engine=create_engine(url_or_path,**opts)
        self.Session=sessionmaker(bind=self.engine,expire_on_commit=False)
        if create_schema: Base.metadata.create_all(self.engine)

    @contextmanager
    def _session(self):
        s=self.Session()
        try:
            yield s; s.commit()
        except Exception:
            s.rollback(); raise
        finally: s.close()

    @staticmethod
    def user_dict(u: User) -> dict:
        return {"user_id":u.user_id,"email":u.email,"quiet_start":u.quiet_start,
                "quiet_end":u.quiet_end,"is_active":u.is_active}

    def create_user(self,user_id:str,email:str,password_hash:str)->dict:
        with self._session() as s:
            u=User(user_id=user_id,email=email.lower(),password_hash=password_hash)
            s.add(u); s.flush(); return self.user_dict(u)

    def find_user_by_email(self,email:str)->User|None:
        with self._session() as s: return s.scalar(select(User).where(User.email==email.lower()))

    def find_user(self,user_id:str)->User|None:
        with self._session() as s: return s.get(User,user_id)

    def get_user(self,user_id:str)->dict:
        with self._session() as s:
            u=s.get(User,user_id)
            if u is None:
                u=User(user_id=user_id,email=f"{user_id}@legacy.invalid",password_hash="!")
                s.add(u); s.flush()
            return self.user_dict(u)

    def set_quiet_hours(self,user_id:str,start:str,end:str)->dict:
        with self._session() as s:
            u=s.get(User,user_id)
            if u is None:
                u=User(user_id=user_id,email=f"{user_id}@legacy.invalid",password_hash="!")
                s.add(u)
            u.quiet_start=start; u.quiet_end=end; s.flush(); return self.user_dict(u)

    def insert_alert(self,**fields:Any)->int:
        if isinstance(fields.get("simulate_failures"),str):
            fields["simulate_failures"]=[v for v in fields["simulate_failures"].split(",") if v]
        if isinstance(fields.get("needs_ml"),int): fields["needs_ml"]=bool(fields["needs_ml"])
        if isinstance(fields.get("received_at"),str): fields["received_at"]=datetime.fromisoformat(fields["received_at"])
        with self._session() as s:
            a=Alert(**fields); s.add(a); s.flush(); return a.id

    def update_alert(self,alert_id:int,**fields:Any)->None:
        with self._session() as s:
            a=s.get(Alert,alert_id)
            if a:
                for k,v in fields.items(): setattr(a,k,v)

    def get_alert(self,alert_id:int,user_id:str|None=None)->dict|None:
        with self._session() as s:
            q=select(Alert).where(Alert.id==alert_id)
            if user_id is not None: q=q.where(Alert.user_id==user_id)
            a=s.scalar(q); return _alert_dict(a) if a else None

    def recent_alerts(self,user_id:str,since_iso:str)->list[dict]:
        since=datetime.fromisoformat(since_iso)
        with self._session() as s:
            rows=s.scalars(select(Alert).where(Alert.user_id==user_id,Alert.received_at>=since,
                Alert.status!="suppressed").order_by(Alert.id)).all()
            return [{"id":a.id,"text":a.text,"fingerprint":a.fingerprint} for a in rows]

    def held_alerts(self,user_id:str)->list[dict]:
        with self._session() as s:
            rows=s.scalars(select(Alert).where(Alert.user_id==user_id,Alert.status=="held").order_by(Alert.id)).all()
            return [_alert_dict(a) for a in rows]

    def add_attempt(self,alert_id:int,channel:str,status:str,error:str|None,at:str)->None:
        with self._session() as s:
            s.add(DeliveryAttempt(alert_id=alert_id,channel=channel,status=status,error=error,
                attempted_at=datetime.fromisoformat(at)))

    def attempts_for(self,alert_id:int,user_id:str|None=None)->list[dict]:
        with self._session() as s:
            q=select(DeliveryAttempt).join(Alert).where(Alert.id==alert_id)
            if user_id is not None: q=q.where(Alert.user_id==user_id)
            rows=s.scalars(q.order_by(DeliveryAttempt.id)).all()
            return [{"channel":r.channel,"status":r.status,"error":r.error,
                     "attempted_at":r.attempted_at.isoformat()} for r in rows]

    def metrics(self,user_id:str|None=None)->dict:
        with self._session() as s:
            q=select(Alert.status,func.count(Alert.id)).group_by(Alert.status)
            aq=select(func.count(DeliveryAttempt.id)).join(Alert).where(
                DeliveryAttempt.status=="delivered",DeliveryAttempt.channel!="push")
            if user_id is not None:
                q=q.where(Alert.user_id==user_id); aq=aq.where(Alert.user_id==user_id)
            counts={k:v for k,v in s.execute(q)}; fallback=s.scalar(aq) or 0
        total=sum(counts.values()); delivered=counts.get("delivered",0); failed=counts.get("failed",0)
        noise=counts.get("suppressed",0)+counts.get("held",0)
        return {"total_alerts":total,"by_status":counts,
            "noise_reduction_pct":round(100*noise/total,1) if total else 0.0,
            "delivery_success_pct":round(100*delivered/(delivered+failed),1) if delivered+failed else None,
            "fallbacks_used":fallback}


    def list_alerts(self, user_id: str, urgency: str | None = None,
                    status: str | None = None, limit: int = 100) -> list[dict]:
        """Return recent alerts belonging only to the authenticated account."""
        with self._session() as s:
            q = select(Alert).where(Alert.user_id == user_id)
            if urgency:
                q = q.where(Alert.urgency == urgency)
            if status:
                q = q.where(Alert.status == status)
            rows = s.scalars(q.order_by(Alert.received_at.desc(), Alert.id.desc()).limit(limit)).all()
            return [_alert_dict(row) for row in rows]


    def list_delivery_attempts(self, user_id: str, limit: int = 200) -> list[dict]:
        """Return delivery attempts joined to alerts owned by the authenticated account."""
        with self._session() as s:
            rows = s.execute(
                select(DeliveryAttempt, Alert)
                .join(Alert, DeliveryAttempt.alert_id == Alert.id)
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
                    "alert": _alert_dict(alert),
                }
                for attempt, alert in rows
            ]
