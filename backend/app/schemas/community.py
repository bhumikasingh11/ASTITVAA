from pydantic import BaseModel, Field
from datetime import datetime
from typing import List, Optional

# Backend-enforced response word limit for the MVP (see app/utils/content_filter.py).
RESPONSE_MAX_WORDS = 150


class IssueCreate(BaseModel):
    category: str = Field(..., max_length=100)
    description: str = Field(..., max_length=1000)

class IssueRead(BaseModel):
    id: int
    category: str
    description: str
    created_at: datetime
    status: str
    response_count: int = 0

    class Config:
        from_attributes = True

class ResponseCreate(BaseModel):
    # Character ceiling is generous; the real limit enforced is RESPONSE_MAX_WORDS
    # words, checked in the /community router via content_filter.is_content_allowed.
    content: str = Field(..., max_length=1500)

class ResponseRead(BaseModel):
    id: int
    issue_id: int
    content: str
    created_at: datetime
    status: str

    class Config:
        from_attributes = True

class ReportCreate(BaseModel):
    issue_id: Optional[int] = None
    response_id: Optional[int] = None
    reason: str = Field(..., max_length=200)

    class Config:
        from_attributes = True
