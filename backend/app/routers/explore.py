from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.models.user import User
from app.models.profile import Profile
from app.models.skill import Skill
from app.models.experience import WorkExperience
from app.models.story import Story
from app.schemas.explore import ExploreCard, PublicProfile, PublicSkill, PublicExperience, PublicStory

router = APIRouter(prefix="/api/explore", tags=["explore"])


@router.get("", response_model=List[ExploreCard])
def explore(
    search: Optional[str] = Query(None),
    skill: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(Profile, User).join(User, Profile.user_id == User.id)

    if search:
        like = f"%{search}%"
        query = query.filter(
            or_(
                User.full_name.ilike(like),
                Profile.primary_occupation.ilike(like),
                Profile.current_city.ilike(like),
            )
        )

    rows = query.order_by(Profile.created_at.desc()).limit(60).all()

    cards = []
    for profile, user in rows:
        skills = db.query(Skill).filter(Skill.user_id == user.id, Skill.is_public == True).all()
        skill_names = [s.name for s in skills]

        if skill and skill.lower() not in [s.lower() for s in skill_names] and skill.lower() not in (profile.primary_occupation or "").lower():
            continue

        story = db.query(Story).filter(Story.user_id == user.id, Story.is_public == True).first()
        intro = None
        if story:
            intro = story.introduction_english or story.introduction_original

        cards.append(
            ExploreCard(
                public_id=profile.public_id,
                full_name=user.full_name,
                primary_occupation=profile.primary_occupation,
                years_experience=profile.years_experience if profile.experience_public else None,
                current_city=profile.current_city if profile.location_public else None,
                profile_photo_url=profile.profile_photo_url if profile.photo_public else None,
                introduction=(intro[:180] if intro else None),
                skills=skill_names,
            )
        )
    return cards


@router.get("/{public_id}", response_model=PublicProfile)
def get_public_profile(public_id: str, db: Session = Depends(get_db)):
    profile = db.query(Profile).filter(Profile.public_id == public_id).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Astitva profile not found.")
    user = db.query(User).filter(User.id == profile.user_id).first()

    skills = db.query(Skill).filter(Skill.user_id == user.id, Skill.is_public == True).all()
    experiences = db.query(WorkExperience).filter(WorkExperience.user_id == user.id, WorkExperience.is_public == True).all()
    story = db.query(Story).filter(Story.user_id == user.id, Story.is_public == True).first()

    public_story = None
    if story:
        public_story = PublicStory(
            introduction=story.introduction_original,
            introduction_english=story.introduction_english,
            migration_story=story.migration_story_original,
            migration_story_english=story.migration_story_english,
            work_journey=story.work_journey_original,
            work_journey_english=story.work_journey_english,
            contributions=story.contributions_original,
            contributions_english=story.contributions_english,
            achievements=story.achievements_original,
            achievements_english=story.achievements_english,
        )

    return PublicProfile(
        astitva_id=profile.astitva_id,
        public_id=profile.public_id,
        full_name=user.full_name,
        profile_photo_url=profile.profile_photo_url if profile.photo_public else None,
        primary_occupation=profile.primary_occupation,
        years_experience=profile.years_experience if profile.experience_public else None,
        current_city=profile.current_city if profile.location_public else None,
        languages=profile.languages if profile.languages_public else None,
        skills=[PublicSkill(name=s.name) for s in skills],
        experiences=[
            PublicExperience(job_title=e.job_title, organization=e.organization, duration=e.duration, description=e.description)
            for e in experiences
        ],
        story=public_story,
    )
