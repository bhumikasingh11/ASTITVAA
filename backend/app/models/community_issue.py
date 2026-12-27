from sqlalchemy import Column, Integer, String, Text, DateTime, Enum
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.database import Base


class CommunityIssue(Base):
    __tablename__ = "community_issues"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
    status = Column(
        Enum("published", "hidden", name="issue_status"),
        nullable=False,
        default="published"
    )

    responses = relationship(
        "CommunityResponse",
        back_populates="issue",
        cascade="all, delete-orphan"
    )