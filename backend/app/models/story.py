from datetime import datetime
from sqlalchemy import Column, String, DateTime, Integer, Boolean, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


class Story(Base):
    __tablename__ = "stories"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    # original text as written by the user, never overwritten
    introduction_original = Column(Text, nullable=True)
    introduction_language = Column(String(20), nullable=True)
    introduction_english = Column(Text, nullable=True)

    migration_story_original = Column(Text, nullable=True)
    migration_story_language = Column(String(20), nullable=True)
    migration_story_english = Column(Text, nullable=True)

    reason_for_migration = Column(String(255), nullable=True)

    work_journey_original = Column(Text, nullable=True)
    work_journey_language = Column(String(20), nullable=True)
    work_journey_english = Column(Text, nullable=True)

    contributions_original = Column(Text, nullable=True)
    contributions_language = Column(String(20), nullable=True)
    contributions_english = Column(Text, nullable=True)

    achievements_original = Column(Text, nullable=True)
    achievements_language = Column(String(20), nullable=True)
    achievements_english = Column(Text, nullable=True)

    is_public = Column(Boolean, default=True)

    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="story")
