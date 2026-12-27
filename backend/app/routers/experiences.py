from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.experience import WorkExperience
from app.schemas.experience import ExperienceCreate, ExperienceUpdate, ExperienceOut
from app.utils.deps import get_current_user

router = APIRouter(prefix="/api/experiences", tags=["experiences"])


@router.get("/me", response_model=List[ExperienceOut])
def list_my_experiences(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(WorkExperience).filter(WorkExperience.user_id == current_user.id).order_by(WorkExperience.created_at.desc()).all()


@router.post("", response_model=ExperienceOut, status_code=status.HTTP_201_CREATED)
def create_experience(payload: ExperienceCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exp = WorkExperience(user_id=current_user.id, **payload.model_dump())
    db.add(exp)
    db.commit()
    db.refresh(exp)
    return exp


@router.put("/{experience_id}", response_model=ExperienceOut)
def update_experience(experience_id: int, payload: ExperienceUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exp = db.query(WorkExperience).filter(WorkExperience.id == experience_id, WorkExperience.user_id == current_user.id).first()
    if not exp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Experience not found.")
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(exp, key, value)
    db.commit()
    db.refresh(exp)
    return exp


@router.delete("/{experience_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_experience(experience_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exp = db.query(WorkExperience).filter(WorkExperience.id == experience_id, WorkExperience.user_id == current_user.id).first()
    if not exp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Experience not found.")
    db.delete(exp)
    db.commit()
    return None
