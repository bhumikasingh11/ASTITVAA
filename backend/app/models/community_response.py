from sqlalchemy import Column, Integer, Text,String, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from app.database import Base

class CommunityResponse(Base):
    __tablename__ = "community_responses"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("community_issues.id", ondelete="CASCADE"), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    status = Column(String(20), nullable=False, default="published")

    issue = relationship("CommunityIssue", back_populates="responses")
