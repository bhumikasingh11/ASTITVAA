from typing import Optional
from pydantic import BaseModel


class ExperienceCreate(BaseModel):
    job_title: str
    organization: Optional[str] = None
    duration: Optional[str] = None
    description: Optional[str] = None
    is_public: bool = True


class ExperienceUpdate(BaseModel):
    job_title: Optional[str] = None
    organization: Optional[str] = None
    duration: Optional[str] = None
    description: Optional[str] = None
    is_public: Optional[bool] = None


class ExperienceOut(BaseModel):
    id: int
    job_title: str
    organization: Optional[str] = None
    duration: Optional[str] = None
    description: Optional[str] = None
    is_public: bool

    class Config:
        from_attributes = True
