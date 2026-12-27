from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

CaseStatus = Literal["draft", "submitted", "under_review", "resolved"]
CasePriority = Literal["low", "normal", "high", "critical"]


class CaseCreate(BaseModel):
    saathi_request_id: Optional[str] = None
    idempotency_key: Optional[str] = Field(None, max_length=64)
    pathway: str = Field("unsure", max_length=30)
    category: str = Field(..., min_length=2, max_length=120)
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10, max_length=6000)
    draft_text: Optional[str] = Field(None, max_length=8000)
    original_transcript: Optional[str] = Field(None, max_length=6000)
    original_language: Optional[str] = Field("en", max_length=20)
    incident_date: Optional[str] = Field(None, max_length=60)
    location_text: Optional[str] = Field(None, max_length=255)
    respondent_name: Optional[str] = Field(None, max_length=160)
    amount_disputed: Optional[str] = Field(None, max_length=80)
    priority: CasePriority = "normal"
    submit_immediately: bool = False


class CaseUpdateFields(BaseModel):
    title: Optional[str] = Field(None, min_length=3, max_length=200)
    category: Optional[str] = Field(None, min_length=2, max_length=120)
    description: Optional[str] = Field(None, min_length=10, max_length=6000)
    draft_text: Optional[str] = Field(None, max_length=8000)
    incident_date: Optional[str] = Field(None, max_length=60)
    location_text: Optional[str] = Field(None, max_length=255)
    respondent_name: Optional[str] = Field(None, max_length=160)
    amount_disputed: Optional[str] = Field(None, max_length=80)


class CaseNoteCreate(BaseModel):
    message: str = Field(..., min_length=3, max_length=3000)


class AdminStatusChange(BaseModel):
    status: CaseStatus
    remark: Optional[str] = Field(None, max_length=2000)


class AdminRemarkCreate(BaseModel):
    message: str = Field(..., min_length=2, max_length=3000)
    is_internal: bool = False


class EvidenceOut(BaseModel):
    id: str
    case_id: str
    original_filename: str
    mime_type: str
    file_size: int
    sha256_hash: str
    caption: Optional[str] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True


class CaseUpdateOut(BaseModel):
    id: str
    case_id: str
    author_role: str
    update_type: str
    old_status: Optional[str] = None
    new_status: Optional[str] = None
    message: str
    is_internal: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class CaseListItem(BaseModel):
    id: str
    case_code: str
    pathway: str
    category: str
    title: str
    status: str
    priority: str
    location_text: Optional[str] = None
    evidence_count: int = 0
    created_at: datetime
    submitted_at: Optional[datetime] = None
    updated_at: datetime

    class Config:
        from_attributes = True


class CaseDetailOut(BaseModel):
    id: str
    case_code: str
    user_id: str
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    saathi_request_id: Optional[str] = None
    pathway: str
    category: str
    title: str
    description: str
    draft_text: Optional[str] = None
    original_transcript: Optional[str] = None
    original_language: Optional[str] = None
    incident_date: Optional[str] = None
    location_text: Optional[str] = None
    respondent_name: Optional[str] = None
    amount_disputed: Optional[str] = None
    status: str
    priority: str
    created_at: datetime
    submitted_at: Optional[datetime] = None
    updated_at: datetime
    evidence: List[EvidenceOut] = []
    updates: List[CaseUpdateOut] = []
    tracking_notice: str = (
        "This case ID is for internal Astitva tracking only. It is NOT a filing with "
        "any government department, labour office, or police station."
    )

    class Config:
        from_attributes = True
