from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.profile import Profile
from app.models.story import Story
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, UserOut
from app.services.security import hash_password, verify_password, create_access_token
from app.utils.deps import get_current_user

from app.services.cloudinary_service import delete_profile_photo

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="An account with this email already exists.")

    user = User(
        full_name=payload.full_name.strip(),
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        preferred_language=payload.preferred_language or "en",
    )
    db.add(user)
    db.flush()

    # auto-create an empty profile + story so "Create Astitva" flow has a home
    profile = Profile(user_id=user.id)
    story = Story(user_id=user.id)
    db.add(profile)
    db.add(story)

    db.commit()
    db.refresh(user)

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")

    token = create_access_token(user.id)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


@router.delete("/account", status_code=status.HTTP_200_OK)
def delete_account(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Attempt photo cleanup if profile exists
    if current_user.profile and current_user.profile.public_id:
        delete_profile_photo(current_user.profile.public_id)

    db.delete(current_user)
    db.commit()
    return {"status": "ok", "detail": "Account deleted successfully."}

