import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database import Base


def gen_uuid():
    return str(uuid.uuid4())


class SaathiRequest(Base):
    __tablename__ = "saathi_requests"

    id = Column(String(36), primary_key=True, default=gen_uuid)
    # nullable -> guest requests are not persisted unless user chooses to save; user_id set only when authenticated & saved
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)

    original_text = Column(Text, nullable=False)
    original_language = Column(String(20), nullable=True)
    english_text = Column(Text, nullable=True)

    category_input = Column(String(100), nullable=True)
    pathway = Column(String(30), nullable=True, default="unsure")
    target_language = Column(String(20), nullable=True, default="en")

    # structured AI response, stored as JSON
    ai_response = Column(JSON, nullable=True)
    # full multi-turn conversation history, stored as JSON list
    conversation_history = Column(JSON, nullable=True)
    # generated editable complaint/application draft
    complaint_draft = Column(JSON, nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="saathi_requests")
