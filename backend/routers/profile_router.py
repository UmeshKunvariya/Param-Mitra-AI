from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from database import get_db
from models import User, UserProfile
from auth import get_default_user

router = APIRouter(prefix="/api/profile", tags=["profile"])


class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    age: Optional[int] = None
    interests: Optional[List[str]] = None
    fears: Optional[List[str]] = None
    goals: Optional[List[str]] = None
    medical_info: Optional[str] = None
    close_people: Optional[List[Dict[str, str]]] = None
    preferences: Optional[Dict[str, Any]] = None


class ProfileResponse(BaseModel):
    full_name: str
    age: int
    interests: list
    fears: list
    goals: list
    medical_info: str
    close_people: list
    preferences: dict
    personality_notes: str

    class Config:
        from_attributes = True


@router.get("/", response_model=ProfileResponse)
def get_profile(user: User = Depends(get_default_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return ProfileResponse(
        full_name=profile.full_name or "",
        age=profile.age or 0,
        interests=profile.interests or [],
        fears=profile.fears or [],
        goals=profile.goals or [],
        medical_info=profile.medical_info or "",
        close_people=profile.close_people or [],
        preferences=profile.preferences or {},
        personality_notes=profile.personality_notes or "",
    )


@router.put("/", response_model=ProfileResponse)
def update_profile(data: ProfileUpdate, user: User = Depends(get_default_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    if not profile:
        profile = UserProfile(user_id=user.id)
        db.add(profile)

    if data.full_name is not None:
        profile.full_name = data.full_name
    if data.age is not None:
        profile.age = data.age
    if data.interests is not None:
        profile.interests = data.interests
    if data.fears is not None:
        profile.fears = data.fears
    if data.goals is not None:
        profile.goals = data.goals
    if data.medical_info is not None:
        profile.medical_info = data.medical_info
    if data.close_people is not None:
        profile.close_people = data.close_people
    if data.preferences is not None:
        profile.preferences = data.preferences

    db.commit()
    db.refresh(profile)

    return ProfileResponse(
        full_name=profile.full_name or "",
        age=profile.age or 0,
        interests=profile.interests or [],
        fears=profile.fears or [],
        goals=profile.goals or [],
        medical_info=profile.medical_info or "",
        close_people=profile.close_people or [],
        preferences=profile.preferences or {},
        personality_notes=profile.personality_notes or "",
    )
