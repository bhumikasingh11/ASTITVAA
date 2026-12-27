import re
from datetime import date, datetime
from typing import Literal, Optional
from urllib.parse import urlsplit
from pydantic import BaseModel, Field, field_validator, model_validator

ResourceCategory = Literal[
    "labour_office",
    "legal_aid",
    "women_support",
    "child_protection",
    "government_scheme",
    "migrant_support",
    "verified_ngo",
    "emergency",
]

VerificationStatus = Literal["verified", "pending", "unverified", "outdated"]


def is_permitted_official_source_url(url: str) -> bool:
    try:
        host = (urlsplit(url).hostname or "").lower().rstrip(".")
    except ValueError:
        return False
    return (
        host == "gov.in"
        or host.endswith(".gov.in")
        or host == "nic.in"
        or host.endswith(".nic.in")
        or host == "dslsa.org"
    )


class SupportResourceBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    category: ResourceCategory
    subcategory: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    district: Optional[str] = Field(None, max_length=100)
    city: Optional[str] = Field(None, max_length=100)
    locality: Optional[str] = Field(None, max_length=150)
    coverage: Literal["national", "state", "district", "city"] = "national"
    contact_phone: Optional[str] = Field(None, max_length=60)
    contact_email: Optional[str] = Field(None, max_length=150)
    address: Optional[str] = Field(None, max_length=300)
    opening_hours: Optional[str] = Field(None, max_length=150)
    description: str = Field(..., min_length=5, max_length=2000)
    official_source_url: str = Field(..., min_length=8, max_length=500)
    source_name: Optional[str] = Field(None, max_length=160)
    problem_tags: Optional[str] = Field(None, max_length=300)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    coordinate_source: Optional[Literal["official_published", "verified_address_derived"]] = None
    verification_status: VerificationStatus = "pending"
    is_verified: bool = False
    verification_note: Optional[str] = Field(None, max_length=300)
    last_verified_date: Optional[date] = None
    is_active: bool = True

    @field_validator("official_source_url")
    @classmethod
    def check_url(cls, v: str) -> str:
        val = (v or "").strip()
        if not val.startswith(("http://", "https://")):
            raise ValueError("Official source URL must start with http:// or https://")
        return val


class SupportResourceCreate(SupportResourceBase):
    @model_validator(mode="after")
    def require_verification_provenance(self):
        has_latitude = self.latitude is not None
        has_longitude = self.longitude is not None
        if has_latitude != has_longitude:
            raise ValueError("Latitude and longitude must be supplied together.")
        if has_latitude and not self.coordinate_source:
            raise ValueError("Coordinates require a coordinate source.")
        if self.is_verified or self.verification_status == "verified":
            if not self.is_verified or self.verification_status != "verified":
                raise ValueError("Verified resources must use both verified status fields.")
            if not self.last_verified_date or not self.source_name or not self.verification_note:
                raise ValueError("Verified resources require a source name, verification note, and last-checked date.")
            if not self.official_source_url.startswith("https://"):
                raise ValueError("Verified resources must use an HTTPS official source URL.")
            if not is_permitted_official_source_url(self.official_source_url):
                raise ValueError("Verified resources must use an allowed official government or legal-services source.")
            if self.last_verified_date > date.today():
                raise ValueError("The last-checked date cannot be in the future.")
        return self


class SupportResourceUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=200)
    category: Optional[ResourceCategory] = None
    subcategory: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    district: Optional[str] = Field(None, max_length=100)
    city: Optional[str] = Field(None, max_length=100)
    locality: Optional[str] = Field(None, max_length=150)
    coverage: Optional[Literal["national", "state", "district", "city"]] = None
    contact_phone: Optional[str] = Field(None, max_length=60)
    contact_email: Optional[str] = Field(None, max_length=150)
    address: Optional[str] = Field(None, max_length=300)
    opening_hours: Optional[str] = Field(None, max_length=150)
    description: Optional[str] = Field(None, min_length=5, max_length=2000)
    official_source_url: Optional[str] = Field(None, min_length=8, max_length=500)
    source_name: Optional[str] = Field(None, max_length=160)
    problem_tags: Optional[str] = Field(None, max_length=300)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    coordinate_source: Optional[Literal["official_published", "verified_address_derived"]] = None
    verification_status: Optional[VerificationStatus] = None
    is_verified: Optional[bool] = None
    verification_note: Optional[str] = Field(None, max_length=300)
    last_verified_date: Optional[date] = None
    is_active: Optional[bool] = None


class SupportResourceOut(SupportResourceBase):
    id: str
    distance_km: Optional[float] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


def _validate_contact_phone(value: str) -> str:
    cleaned = (value or "").strip()
    if not re.fullmatch(r"[\d+\-\s()]{3,30}", cleaned):
        raise ValueError("Phone number may only contain digits, spaces, +, -, and parentheses.")
    digits = re.sub(r"\D", "", cleaned)
    if len(digits) < 3 or len(digits) > 15:
        raise ValueError("Phone number must contain between 3 and 15 digits.")
    return cleaned


class EmergencyContactCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    phone: str = Field(..., min_length=3, max_length=30)
    relationship: Optional[str] = Field(None, max_length=60)
    is_primary: bool = False

    @field_validator("name")
    @classmethod
    def check_name(cls, v: str) -> str:
        val = (v or "").strip()
        if not val:
            raise ValueError("Contact name is required.")
        return val

    @field_validator("phone")
    @classmethod
    def check_phone(cls, v: str) -> str:
        return _validate_contact_phone(v)


class EmergencyContactUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=120)
    phone: Optional[str] = Field(None, min_length=3, max_length=30)
    relationship: Optional[str] = Field(None, max_length=60)
    is_primary: Optional[bool] = None

    @field_validator("name")
    @classmethod
    def check_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        val = v.strip()
        if not val:
            raise ValueError("Contact name cannot be empty.")
        return val

    @field_validator("phone")
    @classmethod
    def check_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        return _validate_contact_phone(v)


class EmergencyContactOut(BaseModel):
    id: str
    name: str
    phone: str
    relationship: Optional[str] = None
    is_primary: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class SosAlertCreate(BaseModel):
    message: str = Field(..., min_length=3, max_length=1000)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    location_timestamp: Optional[datetime] = None
    channel: Literal["internal_log", "sms_prepared"] = "internal_log"


class SosAlertOut(BaseModel):
    id: str
    message: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_timestamp: Optional[datetime] = None
    channel: str
    external_dispatch_status: str
    created_at: datetime
    notice: str = (
        "This alert is saved privately inside Astitva ONLY. It has NOT been transmitted to "
        "police, 112, or any emergency service."
    )

    class Config:
        from_attributes = True


class AuditLogOut(BaseModel):
    id: str
    actor_id: Optional[str] = None
    actor_email: Optional[str] = None
    action: str
    target_type: str
    target_id: str
    details: Optional[dict] = None
    created_at: datetime

    class Config:
        from_attributes = True
