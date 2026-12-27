from typing import Optional, List, Literal
from datetime import datetime
from pydantic import BaseModel, Field

PathwayType = Literal["worker", "woman", "child", "unsure"]


class SaathiMessageTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=4000)
    language: Optional[str] = None
    english_content: Optional[str] = None


class SaathiAnalyzeRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=4000)
    category: Optional[str] = None
    pathway: PathwayType = "unsure"
    target_language: Optional[str] = None  # "en", "hi", "hi-Latn"
    original_transcript: Optional[str] = None
    save: bool = False


class SaathiChatRequest(BaseModel):
    conversation_id: Optional[str] = None
    message: str = Field(..., min_length=2, max_length=4000)
    pathway: PathwayType = "unsure"
    category: Optional[str] = None
    target_language: Optional[str] = None  # user-selected UI language: en / hi / hi-Latn
    history: List[SaathiMessageTurn] = []
    original_transcript: Optional[str] = None
    save: bool = True


class SaathiDraftRequest(BaseModel):
    conversation_id: Optional[str] = None
    pathway: PathwayType = "unsure"
    category: Optional[str] = None
    target_language: str = "en"
    summary_context: Optional[str] = None
    history: List[SaathiMessageTurn] = []


class SaathiTranslatePlanRequest(BaseModel):
    ai_response: dict
    source_language: str = "en"
    target_language: str = "hi"


class SaathiComplaintDraft(BaseModel):
    title: str
    category: str
    pathway: str = "unsure"
    to_authority: str = "District Labour Office / Appropriate Authority"
    subject: str
    body: str
    location_text: Optional[str] = None
    incident_date: Optional[str] = None
    respondent_name: Optional[str] = None
    amount_disputed: Optional[str] = None
    evidence_mentioned: List[str] = []
    disclaimer: str = (
        "This is a draft prepared by Astitva Saathi to help you organize your facts. "
        "Please review and edit it carefully before submitting anywhere. "
        "Submitting to My Cases only tracks it inside Astitva and does NOT file an official government complaint."
    )


class SaathiHelpResource(BaseModel):
    type: str = "website"
    name: str
    description: str = ""
    url: str = ""
    phone: Optional[str] = None


class SaathiAIResponse(BaseModel):
    reply: str = ""
    summary: str
    category: str
    urgency: str = "normal"  # normal | urgent | emergency
    possible_concerns: List[str] = []
    immediate_safety: str
    rights_explanation: str = ""
    support_checklist: List[str] = []
    evidence_to_preserve: List[str] = []
    follow_up_questions: List[str] = []
    help_type: str
    safety_note: str
    next_choices: List[str] = []
    official_references: List[SaathiHelpResource] = []
    complaint_draft: Optional[SaathiComplaintDraft] = None
    support_mood: str = "general"
    support_message: str = "You don't have to handle everything at once. Take one step at a time."


class TranslationMeta(BaseModel):
    detected_source_language: Optional[str] = None
    target_language: str = "en"
    incoming_translated: bool = False
    outgoing_translated: bool = False
    fallback: bool = False
    failed: bool = False
    error: Optional[str] = None
    preserved_entities: List[str] = []


class SaathiAnalyzeResponse(BaseModel):
    id: Optional[str] = None
    pathway: str = "unsure"
    original_text: str
    original_transcript: Optional[str] = None
    original_language: Optional[str] = None
    target_language: str = "en"
    english_text: Optional[str] = None
    ai_response: SaathiAIResponse
    translation: Optional[TranslationMeta] = None
    saved: bool = False
    city: Optional[str] = None
    help_resources: List[SaathiHelpResource] = []


class SaathiHistoryItem(BaseModel):
    id: str
    pathway: Optional[str] = "unsure"
    category: Optional[str] = None
    summary: Optional[str] = None
    target_language: Optional[str] = "en"
    has_draft: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class SaathiDetail(BaseModel):
    id: str
    pathway: Optional[str] = "unsure"
    original_text: str
    original_language: Optional[str] = None
    target_language: Optional[str] = "en"
    english_text: Optional[str] = None
    ai_response: dict
    conversation_history: Optional[list] = None
    complaint_draft: Optional[dict] = None
    created_at: datetime

    class Config:
        from_attributes = True
