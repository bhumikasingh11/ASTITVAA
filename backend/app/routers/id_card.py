from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.profile import Profile
from app.models.skill import Skill
from app.models.experience import Experience
from app.schemas.profile import ProfileOut
from app.utils.deps import get_current_user
from app.services.pdf_service import generate_id_pdf
from app.services.qr_service import generate_qr_bytes

router = APIRouter(prefix="/api/id", tags=["id"])


def _profile_dict(profile: Profile, user: User, skills: list = None, experiences: list = None) -> dict:
    return {
        "full_name": user.full_name,
        "astitva_id": profile.astitva_id,
        "public_id": profile.public_id,
        "primary_occupation": profile.primary_occupation,
        "years_experience": profile.years_experience if profile.experience_public else None,
        "current_city": profile.current_city if profile.location_public else None,
        "profile_photo_url": profile.profile_photo_url if profile.photo_public else None,
        "skills": skills or [],
        "experiences": experiences or [],
    }


@router.get("/me", response_model=ProfileOut)
def get_my_id(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found.")
    out = ProfileOut.model_validate(profile)
    out.full_name = current_user.full_name
    return out


@router.get("/{public_id}", response_model=ProfileOut)
def get_public_id(public_id: str, db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.public_id == public_id).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Astitva ID not found.")
    user = db.query(User).filter(User.id == profile.user_id).first()
    out = ProfileOut.model_validate(profile)
    out.full_name = user.full_name
    if not profile.photo_public:
        out.profile_photo_url = None
    if not profile.location_public:
        out.current_city = None
    if not profile.experience_public:
        out.years_experience = None
    return out


@router.get("/{public_id}/qr")
def get_id_qr(public_id: str, db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.public_id == public_id).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Astitva ID not found.")
    png_bytes = generate_qr_bytes(profile.public_id)
    return Response(content=png_bytes, media_type="image/png")


@router.get("/{public_id}/pdf")
def download_id_pdf(public_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.public_id == public_id).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Astitva ID not found.")
    if profile.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only download your own Astitva ID.")
    user = db.query(User).filter(User.id == profile.user_id).first()
    skills = [
        s.name
        for s in db.query(Skill)
        .filter(Skill.user_id == profile.user_id, Skill.is_public == True)
        .all()
    ]
    experiences = [
        {
            "job_title": e.job_title,
            "organization": e.organization,
            "duration": e.duration,
        }
        for e in db.query(Experience)
        .filter(Experience.user_id == profile.user_id, Experience.is_public == True)
        .all()
    ]

    try:
        pdf_bytes = generate_id_pdf(_profile_dict(profile, user, skills=skills, experiences=experiences))
    except Exception:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Could not generate the Astitva ID PDF right now.")

    filename = f"{profile.astitva_id}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
