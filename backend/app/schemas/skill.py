from typing import Optional
from pydantic import BaseModel


class SkillCreate(BaseModel):
    name: str
    is_public: bool = True


class SkillUpdate(BaseModel):
    name: Optional[str] = None
    is_public: Optional[bool] = None


class SkillOut(BaseModel):
    id: int
    name: str
    is_public: bool

    class Config:
        from_attributes = True
