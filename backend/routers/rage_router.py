import os
import uuid
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
from models import User, RageTask, RagePhoto
from auth import get_default_user
from config import UPLOAD_DIR

router = APIRouter(prefix="/api/rage", tags=["rage"])

class RageStatusResponse(BaseModel):
    streak: int
    credits: int
    today_task: Optional[str]
    is_completed: bool
    photo_url: Optional[str]

class CreateTaskRequest(BaseModel):
    task_name: str

@router.get("/status", response_model=RageStatusResponse)
def get_rage_status(user: User = Depends(get_default_user), db: Session = Depends(get_db)):
    # Get today's task
    today = datetime.now(timezone.utc).date()
    today_task = db.query(RageTask).filter(
        RageTask.user_id == user.id,
        RageTask.date >= datetime.combine(today, datetime.min.time(), tzinfo=timezone.utc),
        RageTask.date <= datetime.combine(today, datetime.max.time(), tzinfo=timezone.utc)
    ).first()

    # Calculate streak logic:
    # Check if there's a completed task yesterday.
    yesterday = today - timedelta(days=1)
    yesterday_task = db.query(RageTask).filter(
        RageTask.user_id == user.id,
        RageTask.date >= datetime.combine(yesterday, datetime.min.time(), tzinfo=timezone.utc),
        RageTask.date <= datetime.combine(yesterday, datetime.max.time(), tzinfo=timezone.utc)
    ).first()

    current_streak = 0
    if yesterday_task and yesterday_task.is_completed:
        current_streak = yesterday_task.streak
    
    # If today's task is completed, it should reflect the incremented streak
    if today_task and today_task.is_completed:
        current_streak = today_task.streak

    photo_url = None
    if today_task and today_task.photos:
        photo_url = today_task.photos[0].photo_url

    return RageStatusResponse(
        streak=current_streak,
        credits=user.credits,
        today_task=today_task.task_name if today_task else None,
        is_completed=bool(today_task.is_completed) if today_task else False,
        photo_url=photo_url
    )

@router.post("/task")
def create_daily_task(req: CreateTaskRequest, user: User = Depends(get_default_user), db: Session = Depends(get_db)):
    today = datetime.now(timezone.utc).date()
    existing_task = db.query(RageTask).filter(
        RageTask.user_id == user.id,
        RageTask.date >= datetime.combine(today, datetime.min.time(), tzinfo=timezone.utc)
    ).first()

    if existing_task:
        raise HTTPException(status_code=400, detail="Task already created for today")

    # Determine streak
    yesterday = today - timedelta(days=1)
    yesterday_task = db.query(RageTask).filter(
        RageTask.user_id == user.id,
        RageTask.date >= datetime.combine(yesterday, datetime.min.time(), tzinfo=timezone.utc),
        RageTask.date <= datetime.combine(yesterday, datetime.max.time(), tzinfo=timezone.utc)
    ).first()

    new_streak = 0
    if yesterday_task and yesterday_task.is_completed:
        new_streak = yesterday_task.streak

    new_task = RageTask(
        user_id=user.id,
        task_name=req.task_name,
        streak=new_streak, # Streak only increments after completion
        is_completed=0
    )
    db.add(new_task)
    db.commit()
    db.refresh(new_task)

    return {"message": "Task created", "task_id": new_task.id}

@router.post("/upload")
async def upload_rage_photo(
    file: UploadFile = File(...),
    user: User = Depends(get_default_user),
    db: Session = Depends(get_db)
):
    today = datetime.now(timezone.utc).date()
    today_task = db.query(RageTask).filter(
        RageTask.user_id == user.id,
        RageTask.date >= datetime.combine(today, datetime.min.time(), tzinfo=timezone.utc)
    ).first()

    if not today_task:
        raise HTTPException(status_code=400, detail="Create a task for today first")

    if today_task.is_completed:
         raise HTTPException(status_code=400, detail="Task already completed for today")

    # Save file
    unique_name = f"rage_{uuid.uuid4().hex}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)
    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    # In our context, we don't necessarily need RAG for these photos, but we'll store them.
    new_photo = RagePhoto(
        task_id=today_task.id,
        photo_url=unique_name # We'll serve from uploads
    )
    db.add(new_photo)
    
    # Mark task as completed and update streak/credits
    today_task.is_completed = 1
    today_task.streak += 1
    
    # Award credits: streak * 10
    user.credits += (today_task.streak * 10)
    
    db.commit()

    return {"message": "Photo uploaded and task completed!", "credits_earned": today_task.streak * 10}

@router.delete("/task")
def restart_daily_task(user: User = Depends(get_default_user), db: Session = Depends(get_db)):
    today = datetime.now(timezone.utc).date()
    today_task = db.query(RageTask).filter(
        RageTask.user_id == user.id,
        RageTask.date >= datetime.combine(today, datetime.min.time(), tzinfo=timezone.utc)
    ).first()

    if not today_task:
        raise HTTPException(status_code=404, detail="No task found for today")

    # If it was completed today, we should technically revert the credits and streak
    # But for a "simple" restart, we'll just delete it and let the user decide.
    # To keep it safe, if it was completed, we'll decrement streak back.
    if today_task.is_completed:
        today_task.streak -= 1
        user.credits -= ((today_task.streak + 1) * 10)
    
    db.delete(today_task)
    db.commit()

    return {"message": "Task restarted. Mission aborted."}
