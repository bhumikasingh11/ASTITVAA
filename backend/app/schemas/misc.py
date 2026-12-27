from typing import Optional, List
from pydantic import BaseModel


class TranslationRequest(BaseModel):
    text: str
    target_language: str = "en"
    source_language: Optional[str] = None


class TranslationResponse(BaseModel):
    original_text: str
    translated_text: str
    detected_source_language: Optional[str] = None
    fallback: bool = False


class NearbyServiceOut(BaseModel):
    name: str
    category: str
    address: Optional[str] = None
    distance_meters: Optional[float] = None
    rating: Optional[float] = None
    website: Optional[str] = None
    phone: Optional[str] = None
    directions_url: Optional[str] = None


class NearbyServicesResponse(BaseModel):
    services: List[NearbyServiceOut]
    fallback: bool = False
    message: Optional[str] = None
