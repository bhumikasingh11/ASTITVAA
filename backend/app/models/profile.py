import random
import string
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Integer, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


def gen_astitva_id():
    return f"AST-IND-{random.randint(10000, 99999)}"


def gen_public_id():
    return "".join(random.choices(string.ascii_lowercase + string.digits, k=10))


class Profile(Base):
    __tablename__ = "profiles"

    id = Column(Integer, primary_key=True, autoincrement=True)
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)

    astitva_id = Column(String(30), unique=True, default=gen_astitva_id, nullable=False)
    public_id = Column(String(20), unique=True, default=gen_public_id, nullable=False, index=True)

    profile_photo_url = Column(String(500), nullable=True)
    primary_occupation = Column(String(150), nullable=True)
    years_experience = Column(Integer, default=0)
    current_city = Column(String(150), nullable=True)
    native_place = Column(String(150), nullable=True)
    languages = Column(String(255), nullable=True)  # comma separated

    # visibility flags
    location_public = Column(Boolean, default=True)
    experience_public = Column(Boolean, default=True)
    languages_public = Column(Boolean, default=True)
    photo_public = Column(Boolean, default=True)

    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="profile")
