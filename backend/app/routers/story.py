from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.story import Story
from app.schemas.story import StoryUpdate, StoryOut
from app.utils.deps import get_current_user
from app.services.translate_service import translate_text

router = APIRouter(prefix="/api/story", tags=["story"])

FIELD_MAP = {
    "introduction": "introduction",
    "migration_story": "migration_story",
    "work_journey": "work_journey",
    "contributions": "contributions",
    "achievements": "achievements",
}


def _get_or_create_story(db: Session, user: User) -> Story:
    story = db.query(Story).filter(Story.user_id == user.id).first()
    if not story:
        story = Story(user_id=user.id)
        db.add(story)
        db.commit()
        db.refresh(story)
    return story


@router.get("/me", response_model=StoryOut)
def get_my_story(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _get_or_create_story(db, current_user)


@router.put("/me", response_model=StoryOut)
def update_my_story(payload: StoryUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    story = _get_or_create_story(db, current_user)
    data = payload.model_dump(exclude_unset=True)

    if "is_public" in data:
        story.is_public = data.pop("is_public")

    for field_key, column_prefix in FIELD_MAP.items():
        if field_key in data and data[field_key] is not None:
            original_text = data[field_key]
            language_key = f"{field_key}_language"
            language = data.get(language_key) or "en"

            setattr(story, f"{column_prefix}_original", original_text)
            setattr(story, f"{column_prefix}_language", language)

            if language != "en":
                result = translate_text(original_text, target_language="en", source_language=language)
                setattr(story, f"{column_prefix}_english", result["translated_text"] if not result["fallback"] else None)
            else:
                setattr(story, f"{column_prefix}_english", None)

    if "reason_for_migration" in data:
        story.reason_for_migration = data["reason_for_migration"]

    db.commit()
    db.refresh(story)
    return story
