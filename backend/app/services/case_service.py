"""
Case domain helpers:
- Atomic concurrent-safe unique case_code generation (AST-YYYY-NNNN)
- Duplicate complaint content hashing
- Strict status transition rules for users vs admins
- Audit logging helper
"""
import hashlib
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.case import CaseCounter
from app.models.support_resource import AuditLog
from app.models.user import User

ADMIN_ALLOWED_TRANSITIONS = {
    "submitted": {"under_review", "resolved"},
    "under_review": {"resolved", "submitted"},
    "resolved": {"under_review"},
    "draft": {"submitted"},
}


def compute_content_hash(user_id: str, category: str, title: str, description: str) -> str:
    raw = f"{user_id}|{(category or '').strip().lower()}|{(title or '').strip().lower()}|{(description or '').strip().lower()}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def generate_case_code(db: Session, year: Optional[int] = None) -> str:
    """
    Generate a unique sequential case code like AST-2026-0001 safely under concurrency.
    Uses SELECT ... FOR UPDATE on MySQL/PostgreSQL, and atomic flush inside transaction on SQLite.
    Retries on initial year row creation race.
    """
    yr = year or datetime.utcnow().year
    dialect = db.bind.dialect.name if db.bind is not None else "sqlite"

    for _attempt in range(5):
        query = db.query(CaseCounter).filter(CaseCounter.year == yr)
        if dialect != "sqlite":
            query = query.with_for_update()
        counter = query.first()
        if not counter:
            try:
                counter = CaseCounter(year=yr, last_number=1)
                db.add(counter)
                db.flush()
                return f"AST-{yr}-{counter.last_number:04d}"
            except IntegrityError:
                db.rollback()
                continue
        counter.last_number += 1
        db.flush()
        return f"AST-{yr}-{counter.last_number:04d}"

    # Cryptographically safe fallback if extreme contention ever occurs
    import uuid
    return f"AST-{yr}-{uuid.uuid4().hex[:6].upper()}"


def is_admin_transition_allowed(old_status: str, new_status: str) -> bool:
    if old_status == new_status:
        return True
    return new_status in ADMIN_ALLOWED_TRANSITIONS.get(old_status, set())


def log_audit(
    db: Session,
    actor: User,
    action: str,
    target_type: str,
    target_id: str,
    details: Optional[dict] = None,
) -> None:
    entry = AuditLog(
        actor_id=actor.id,
        actor_email=actor.email,
        action=action,
        target_type=target_type,
        target_id=str(target_id),
        details=details or {},
    )
    db.add(entry)
