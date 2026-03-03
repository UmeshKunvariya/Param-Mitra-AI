from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import SessionLocal
from models import WellnessSignal, ChatMessage, User
from wellness_engine import (
    estimate_burnout_risk, 
    estimate_stress_spike, 
    estimate_productivity_drop,
    get_wellness_summary
)
from datetime import datetime, timedelta, timezone
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(prefix="/wellness", tags=["wellness"])

# Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class SignalCreate(BaseModel):
    sleep_hours: float
    study_hours: float
    stress_level: float
    deadline_days_left: int
    mood_score: float

@router.post("/signals")
def log_signal(signal: SignalCreate, db: Session = Depends(get_db)):
    # Always using user_id=1 for now as per system design
    new_signal = WellnessSignal(
        user_id=1,
        sleep_hours=signal.sleep_hours,
        study_hours=signal.study_hours,
        stress_level=signal.stress_level,
        deadline_days_left=signal.deadline_days_left,
        mood_score=signal.mood_score
    )
    db.add(new_signal)
    db.commit()
    db.refresh(new_signal)
    return {"status": "success", "id": new_signal.id}

@router.get("/predictions")
def get_predictions(db: Session = Depends(get_db)):
    signals = db.query(WellnessSignal).filter(WellnessSignal.user_id == 1).order_by(WellnessSignal.created_at.asc()).all()
    
    burnout_risk = estimate_burnout_risk(signals)
    stress_spike = estimate_stress_spike(signals)
    prod_drop = estimate_productivity_drop(signals)
    summary = get_wellness_summary(signals, burnout_risk, stress_spike)
    
    return {
        "burnout_risk": burnout_risk,
        "stress_spike_prob": stress_spike,
        "productivity_drop_prob": prod_drop,
        "summary": summary,
        "latest_signal": signals[-1] if signals else None
    }

@router.get("/mood-history")
def get_mood_history(db: Session = Depends(get_db)):
    # Fetch mood from chat messages over the last 7 days
    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=7)
    messages = db.query(ChatMessage).filter(
        ChatMessage.user_id == 1,
        ChatMessage.created_at >= seven_days_ago,
        ChatMessage.role == "assistant",
        ChatMessage.mood_detected != ""
    ).order_by(ChatMessage.created_at.asc()).all()
    
    # Format for chart: array of { date: "Mon", severity: 5, mood: "happy" }
    history = []
    for msg in messages:
        # Map mood severity to numeric score if needed, but here we just return detected info
        history.append({
            "timestamp": msg.created_at,
            "date": msg.created_at.strftime("%I:%M %p"), # Time for granular view
            "mood": msg.mood_detected or "neutral",
            "severity": msg.mood_severity or 1
        })
    
    return history
