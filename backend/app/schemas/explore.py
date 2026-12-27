from typing import Optional, List
from pydantic import BaseModel


class ExploreCard(BaseModel):
    public_id: str
    full_name: str
    primary_occupation: Optional[str] = None
    years_experience: Optional[int] = None
    current_city: Optional[str] = None
    profile_photo_url: Optional[str] = None
    introduction: Optional[str] = None
    skills: List[str] = []


class PublicSkill(BaseModel):
    name: str


class PublicExperience(BaseModel):
    job_title: str
    organization: Optional[str] = None
    duration: Optional[str] = None
    description: Optional[str] = None


class PublicStory(BaseModel):
    introduction: Optional[str] = None
    introduction_english: Optional[str] = None
    migration_story: Optional[str] = None
    migration_story_english: Optional[str] = None
    work_journey: Optional[str] = None
    work_journey_english: Optional[str] = None
    contributions: Optional[str] = None
    contributions_english: Optional[str] = None
    achievements: Optional[str] = None
    achievements_english: Optional[str] = None


class PublicProfile(BaseModel):
    astitva_id: str
    public_id: str
    full_name: str
    profile_photo_url: Optional[str] = None
    primary_occupation: Optional[str] = None
    years_experience: Optional[int] = None
    current_city: Optional[str] = None
    languages: Optional[str] = None
    skills: List[PublicSkill] = []
    experiences: List[PublicExperience] = []
    story: Optional[PublicStory] = None
