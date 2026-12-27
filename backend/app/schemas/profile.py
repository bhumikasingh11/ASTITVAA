from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class ProfileUpdate(BaseModel):
    primary_occupation: Optional[str] = None
    years_experience: Optional[int] = None
    current_city: Optional[str] = None
    native_place: Optional[str] = None
    languages: Optional[str] = None
    location_public: Optional[bool] = None
    experience_public: Optional[bool] = None
    languages_public: Optional[bool] = None
    photo_public: Optional[bool] = None


class ProfileOut(BaseModel):
    astitva_id: str
    public_id: str
    profile_photo_url: Optional[str] = None
    primary_occupation: Optional[str] = None
    years_experience: Optional[int] = None
    current_city: Optional[str] = None
    native_place: Optional[str] = None
    languages: Optional[str] = None
    location_public: bool
    experience_public: bool
    languages_public: bool
    photo_public: bool
    full_name: Optional[str] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PhotoUploadOut(BaseModel):
    profile_photo_url: str
