from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.profile import Profile
from app.schemas.profile import ProfileUpdate, ProfileOut, PhotoUploadOut
from app.utils.deps import get_current_user
from app.services.cloudinary_service import upload_profile_photo

router = APIRouter(prefix="/api/profile", tags=["profile"])

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_SIZE = 5 * 1024 * 1024  # 5MB


def _get_or_create_profile(db: Session, user: User) -> Profile:
    profile = db.query(Profile).filter(Profile.user_id == user.id).first()
    if not profile:
        profile = Profile(user_id=user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


def _to_out(profile: Profile, user: User) -> ProfileOut:
    out = ProfileOut.model_validate(profile)
    out.full_name = user.full_name
    return out


@router.get("/me", response_model=ProfileOut)
def get_my_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = _get_or_create_profile(db, current_user)
    return _to_out(profile, current_user)


@router.put("/me", response_model=ProfileOut)
def update_my_profile(payload: ProfileUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = _get_or_create_profile(db, current_user)
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return _to_out(profile, current_user)


@router.post("/photo", response_model=PhotoUploadOut)
async def upload_photo(file: UploadFile = File(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only JPEG, PNG, or WEBP images are allowed.")

    contents = await file.read()
    if len(contents) > MAX_IMAGE_SIZE:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Image must be smaller than 5MB.")

    profile = _get_or_create_profile(db, current_user)

    try:
        url = upload_profile_photo(contents, file.filename or "photo.jpg", profile.public_id)
    except Exception as e:
        import logging
        logging.getLogger("astitva").error(f"Photo upload failed for public_id '{profile.public_id}': {type(e).__name__} - {e}")
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Photo upload failed. Please try again.")

    profile.profile_photo_url = url
    db.commit()
    return PhotoUploadOut(profile_photo_url=url)
