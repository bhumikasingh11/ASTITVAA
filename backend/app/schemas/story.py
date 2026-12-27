from typing import Optional
from pydantic import BaseModel


class StoryUpdate(BaseModel):
    introduction: Optional[str] = None
    introduction_language: Optional[str] = None
    migration_story: Optional[str] = None
    migration_story_language: Optional[str] = None
    reason_for_migration: Optional[str] = None
    work_journey: Optional[str] = None
    work_journey_language: Optional[str] = None
    contributions: Optional[str] = None
    contributions_language: Optional[str] = None
    achievements: Optional[str] = None
    achievements_language: Optional[str] = None
    is_public: Optional[bool] = None


class StoryOut(BaseModel):
    introduction_original: Optional[str] = None
    introduction_language: Optional[str] = None
    introduction_english: Optional[str] = None
    migration_story_original: Optional[str] = None
    migration_story_language: Optional[str] = None
    migration_story_english: Optional[str] = None
    reason_for_migration: Optional[str] = None
    work_journey_original: Optional[str] = None
    work_journey_language: Optional[str] = None
    work_journey_english: Optional[str] = None
    contributions_original: Optional[str] = None
    contributions_language: Optional[str] = None
    contributions_english: Optional[str] = None
    achievements_original: Optional[str] = None
    achievements_language: Optional[str] = None
    achievements_english: Optional[str] = None
    is_public: bool

    class Config:
        from_attributes = True
