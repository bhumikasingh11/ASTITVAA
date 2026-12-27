import uuid
from datetime import datetime
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship
from app.database import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


class CaseCounter(Base):
    """Atomic per-year sequence counter for concurrent-safe unique case_code generation."""
    __tablename__ = "case_counters"

    year = Column(Integer, primary_key=True)
    last_number = Column(Integer, nullable=False, default=0)


class Case(Base):
    __tablename__ = "cases"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    case_code = Column(String(32), unique=True, nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    saathi_request_id = Column(String(36), ForeignKey("saathi_requests.id", ondelete="SET NULL"), nullable=True)

    # Duplicate-submission protection (client-supplied UUID)
    idempotency_key = Column(String(64), unique=True, nullable=True, index=True)
    content_hash = Column(String(64), nullable=True, index=True)

    pathway = Column(String(30), default="unsure", nullable=False)
    category = Column(String(120), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    draft_text = Column(Text, nullable=True)

    # Immutable record of original user voice transcript / language
    original_transcript = Column(Text, nullable=True)
    original_language = Column(String(20), nullable=True, default="en")

    # Optional structured details
    incident_date = Column(String(60), nullable=True)
    location_text = Column(String(255), nullable=True)
    respondent_name = Column(String(160), nullable=True)
    amount_disputed = Column(String(80), nullable=True)

    # Status lifecycle: draft -> submitted -> under_review -> resolved
    status = Column(String(30), default="draft", nullable=False, index=True)
    priority = Column(String(20), default="normal", nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    submitted_at = Column(DateTime, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="cases")
    evidence = relationship("CaseEvidence", back_populates="case", cascade="all, delete-orphan", order_by="CaseEvidence.uploaded_at.desc()")
    updates = relationship("CaseUpdate", back_populates="case", cascade="all, delete-orphan", order_by="CaseUpdate.created_at.asc()")


class CaseEvidence(Base):
    __tablename__ = "case_evidence"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    original_filename = Column(String(255), nullable=False)
    stored_path = Column(String(500), nullable=False)  # relative inside PRIVATE_UPLOAD_DIR
    mime_type = Column(String(100), nullable=False)
    file_size = Column(Integer, nullable=False)
    sha256_hash = Column(String(64), nullable=False)
    caption = Column(String(255), nullable=True)

    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    case = relationship("Case", back_populates="evidence")


class CaseUpdate(Base):
    __tablename__ = "case_updates"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    case_id = Column(String(36), ForeignKey("cases.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    author_role = Column(String(20), nullable=False, default="user")

    update_type = Column(String(30), nullable=False)  # created|note|additional_info|evidence_added|status_change|admin_remark
    old_status = Column(String(30), nullable=True)
    new_status = Column(String(30), nullable=True)
    message = Column(Text, nullable=False)
    is_internal = Column(Boolean, default=False, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    case = relationship("Case", back_populates="updates")
