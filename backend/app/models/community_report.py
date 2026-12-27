from sqlalchemy import Column, Integer, String, DateTime, Enum, func, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class CommunityReport(Base):
    __tablename__ = "community_reports"

    id = Column(Integer, primary_key=True, index=True)
    issue_id = Column(Integer, ForeignKey("community_issues.id", ondelete="SET NULL"), nullable=True)
    response_id = Column(Integer, ForeignKey("community_responses.id", ondelete="SET NULL"), nullable=True)
    reason = Column(String(100), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    status = Column(Enum("pending", "reviewed", name="report_status"), default="pending", nullable=False)

    # relationships for convenience (optional)
    issue = relationship("CommunityIssue", backref="reports", foreign_keys=[issue_id])
    response = relationship("CommunityResponse", backref="reports", foreign_keys=[response_id])
