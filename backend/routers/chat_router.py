from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
from models import User, UserProfile, ChatMessage
from auth import get_default_user
from rag_engine import query_documents, query_emotional_memories, store_emotional_insight
from ai_engine import generate_response

router = APIRouter(prefix="/api/chat", tags=["chat"])


class ChatRequest(BaseModel):
    message: str


class EmergencyContact(BaseModel):
    name: str
    relation: str
    phone: str


class ChatResponse(BaseModel):
    id: int
    role: str
    content: str
    mood: str
    severity: int
    style: str
    created_at: str
    emergency_contacts: List[EmergencyContact]
    needs_intervention: bool


class FeedbackRequest(BaseModel):
    message_id: int
    feedback: int  # -1 or 1


class HistoryItem(BaseModel):
    id: int
    role: str
    content: str
    feedback: int
    created_at: str


@router.post("/", response_model=ChatResponse)
def send_message(
    req: ChatRequest,
    user: User = Depends(get_default_user),
    db: Session = Depends(get_db),
):
    # Get profile
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    profile_data = {}
    if profile:
        profile_data = {
            "full_name": profile.full_name,
            "age": profile.age,
            "interests": profile.interests or [],
            "fears": profile.fears or [],
            "goals": profile.goals or [],
            "medical_info": profile.medical_info or "",
            "close_people": profile.close_people or [],
            "preferences": profile.preferences or {},
            "personality_notes": profile.personality_notes or "",
        }

    # Get RAG context
    rag_results = query_documents(req.message, user.id, k=5)

    # Get emotional memories for context
    emotional_memories = query_emotional_memories(user.id, req.message, k=3)

    # Get chat history
    recent = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == user.id)
        .order_by(ChatMessage.created_at.desc())
        .limit(20)
        .all()
    )
    recent.reverse()
    history = [
        {
            "role": m.role,
            "content": m.content,
            "feedback": m.feedback,
            "style": m.response_style_used,
        }
        for m in recent
    ]

    # Save user message
    user_msg = ChatMessage(
        user_id=user.id,
        role="user",
        content=req.message,
    )
    db.add(user_msg)
    db.commit()

    # Generate AI response with emotional intelligence
    ai_result = generate_response(
        user_message=req.message,
        profile=profile_data,
        rag_results=rag_results,
        chat_history=history,
        emotional_memories=emotional_memories,
    )

    # Save AI message with mood data
    ai_msg = ChatMessage(
        user_id=user.id,
        role="assistant",
        content=ai_result["content"],
        mood_detected=ai_result["mood"],
        mood_severity=ai_result.get("severity", 0),
        intervention_triggered=1 if ai_result.get("needs_intervention") else 0,
        response_style_used=ai_result["style"],
    )
    db.add(ai_msg)
    db.commit()
    db.refresh(ai_msg)

    # Store emotional insight for future reference (learning loop)
    # Lowered threshold to severity >= 2 for richer emotional context
    # Also store positive moods (happy, excited) regardless of severity
    mood = ai_result.get("mood", "neutral")
    severity = ai_result.get("severity", 0)
    positive_moods = ["happy", "excited"]
    should_store = severity >= 2 or mood in positive_moods
    
    if should_store:
        try:
            store_emotional_insight(
                user_id=user.id,
                message=req.message,
                mood=mood,
                severity=severity,
                ai_response=ai_result["content"],
            )
        except Exception:
            pass  # Don't fail the response if memory storage fails

    # Update personality notes based on conversation patterns
    if profile and len(history) > 0 and len(history) % 5 == 0:
        _update_personality_notes(profile, history, db)

    return ChatResponse(
        id=ai_msg.id if ai_result.get("id") != -1 else 0,
        role="assistant",
        content=ai_result["content"],
        mood=ai_result["mood"],
        severity=ai_result.get("severity", 0),
        style=ai_result["style"],
        created_at=ai_msg.created_at.isoformat() if ai_result.get("id") != -1 else "2026-02-23T00:00:00",
        emergency_contacts=[
            EmergencyContact(**c) for c in ai_result.get("emergency_contacts", [])
        ],
        needs_intervention=ai_result.get("needs_intervention", False),
    )


@router.get("/history", response_model=List[HistoryItem])
def get_history(
    limit: int = 50,
    user: User = Depends(get_default_user),
    db: Session = Depends(get_db),
):
    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == user.id)
        .order_by(ChatMessage.created_at.desc())
        .limit(limit)
        .all()
    )
    messages.reverse()
    return [
        HistoryItem(
            id=m.id,
            role=m.role,
            content=m.content,
            feedback=m.feedback,
            created_at=m.created_at.isoformat(),
        )
        for m in messages
    ]


@router.post("/feedback")
def submit_feedback(
    req: FeedbackRequest,
    user: User = Depends(get_default_user),
    db: Session = Depends(get_db),
):
    msg = (
        db.query(ChatMessage)
        .filter(ChatMessage.id == req.message_id, ChatMessage.user_id == user.id)
        .first()
    )
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found")

    msg.feedback = req.feedback
    db.commit()
    return {"detail": "Feedback recorded", "feedback": req.feedback}


@router.delete("/clear")
def clear_chat(
    user: User = Depends(get_default_user),
    db: Session = Depends(get_db),
):
    """Delete all chat messages for the current user."""
    db.query(ChatMessage).filter(ChatMessage.user_id == user.id).delete()
    db.commit()
    return {"detail": "Chat history cleared"}


def _update_personality_notes(profile: UserProfile, history: list, db: Session):
    """Learn from conversation patterns and update personality notes."""
    user_msgs = [m["content"] for m in history if m["role"] == "user"]
    if not user_msgs:
        return

    notes_parts = []
    
    # Detect communication style
    avg_len = sum(len(m) for m in user_msgs) / len(user_msgs)
    if avg_len < 30:
        notes_parts.append("Prefers brief, concise messages")
    elif avg_len > 100:
        notes_parts.append("Tends to write detailed messages")

    # Detect question frequency
    q_ratio = sum(1 for m in user_msgs if "?" in m) / len(user_msgs)
    if q_ratio > 0.6:
        notes_parts.append("Frequently asks questions — values guidance")
    elif q_ratio < 0.2:
        notes_parts.append("Rarely asks questions — more of a sharer/venter")

    # Check feedback patterns
    feedbacks = [m.get("feedback", 0) for m in history if m.get("role") == "assistant"]
    if feedbacks:
        good = sum(1 for f in feedbacks if f > 0)
        bad = sum(1 for f in feedbacks if f < 0)
        if bad > good:
            notes_parts.append("Has disliked several responses — needs different approach")
        elif good > 2:
            notes_parts.append("Generally positive about responses")

    if notes_parts:
        profile.personality_notes = " | ".join(notes_parts)
        db.commit()
