import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, JSON, String, Text
from app.database import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


class SupportResource(Base):
    __tablename__ = "support_resources"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    name = Column(String(200), nullable=False, index=True)
    # labour_office | legal_aid | women_support | child_protection | emergency | government_scheme | migrant_support | verified_ngo
    category = Column(String(50), nullable=False, index=True)
    subcategory = Column(String(100), nullable=True)

    state = Column(String(100), nullable=True, index=True)
    district = Column(String(100), nullable=True, index=True)
    city = Column(String(100), nullable=True, index=True)
    locality = Column(String(150), nullable=True)
    coverage = Column(String(20), nullable=False, default="national")  # national | state | district | city

    contact_phone = Column(String(60), nullable=True)
    contact_email = Column(String(150), nullable=True)
    address = Column(String(300), nullable=True)
    opening_hours = Column(String(150), nullable=True)
    description = Column(Text, nullable=False)
    official_source_url = Column(String(500), nullable=False)
    source_name = Column(String(160), nullable=True)
    problem_tags = Column(String(300), nullable=True)  # comma-separated keywords

    # Official published coordinates only (NULL when unconfirmed — never guessed)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    coordinate_source = Column(String(60), nullable=True)  # official_published | verified_address_derived | null

    # verified | pending | unverified | outdated
    verification_status = Column(String(20), nullable=False, default="pending", index=True)
    is_verified = Column(Boolean, default=False, nullable=False)
    verification_note = Column(String(300), nullable=True)
    last_verified_date = Column(Date, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)

    created_by = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class EmergencyContact(Base):
    """Strictly private user-configured trusted emergency contacts for SOS."""
    __tablename__ = "emergency_contacts"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(120), nullable=False)
    phone = Column(String(30), nullable=False)
    relationship = Column(String(60), nullable=True)
    is_primary = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class SosAlert(Base):
    """
    Internal Astitva SOS log (online connectivity required).
    Explicitly NOT transmitted to police / 112 emergency services.
    """
    __tablename__ = "sos_alerts"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    message = Column(Text, nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    location_timestamp = Column(DateTime, nullable=True)
    channel = Column(String(30), nullable=False, default="internal_log")  # internal_log | sms_prepared
    external_dispatch_status = Column(String(40), nullable=False, default="not_sent_to_authorities")
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    actor_id = Column(String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    actor_email = Column(String(150), nullable=True)
    action = Column(String(80), nullable=False, index=True)
    target_type = Column(String(50), nullable=False)
    target_id = Column(String(64), nullable=False, index=True)
    details = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
