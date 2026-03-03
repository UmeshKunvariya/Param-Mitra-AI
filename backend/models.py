from sqlalchemy import Column, Integer, String, Text, DateTime, Float, ForeignKey, JSON
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    messages = relationship("ChatMessage", back_populates="user", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="user", cascade="all, delete-orphan")
    wellness_signals = relationship("WellnessSignal", back_populates="user", cascade="all, delete-orphan")
    rage_tasks = relationship("RageTask", back_populates="user", cascade="all, delete-orphan")
    credits = Column(Integer, default=0)


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True, nullable=False)
    full_name = Column(String(100), default="")
    age = Column(Integer, default=0)
    interests = Column(JSON, default=list)         # ["coding", "music", ...]
    fears = Column(JSON, default=list)              # ["spiders", "public speaking", ...]
    goals = Column(JSON, default=list)              # ["get fit", "learn AI", ...]
    medical_info = Column(Text, default="")         # free text
    close_people = Column(JSON, default=list)       # [{"name": "Mom", "relation": "Mother", "contact": "..."}]
    preferences = Column(JSON, default=dict)        # {"communication_style": "direct", ...}
    personality_notes = Column(Text, default="")    # AI-generated notes about user's personality
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="profile")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    role = Column(String(20), nullable=False)  # "user" or "assistant"
    content = Column(Text, nullable=False)
    feedback = Column(Integer, default=0)  # -1 bad, 0 neutral, 1 good
    mood_detected = Column(String(50), default="")
    mood_severity = Column(Integer, default=0)  # 1-10 scale from Gemini analysis
    intervention_triggered = Column(Integer, default=0)  # 1 if emergency contacts were shown
    response_style_used = Column(String(50), default="")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="messages")


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    doc_type = Column(String(20), nullable=False)  # "pdf", "image"
    chunk_count = Column(Integer, default=0)
    file_path = Column(String(500), default="")
    uploaded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="documents")


class WellnessSignal(Base):
    __tablename__ = "wellness_signals"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    sleep_hours = Column(Float, default=8.0)
    study_hours = Column(Float, default=0.0)
    stress_level = Column(Float, default=0.5)      # 0.0 to 1.0
    deadline_days_left = Column(Integer, default=7)
    mood_score = Column(Float, default=0.0)        # -1.0 to 1.0
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="wellness_signals")

class RageTask(Base):
    __tablename__ = "rage_tasks"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    task_name = Column(String(100), nullable=False)
    date = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_completed = Column(Integer, default=0)  # 0: no, 1: yes
    streak = Column(Integer, default=0)
    
    user = relationship("User", back_populates="rage_tasks")
    photos = relationship("RagePhoto", back_populates="task", cascade="all, delete-orphan")


class RagePhoto(Base):
    __tablename__ = "rage_photos"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("rage_tasks.id"), nullable=False)
    photo_url = Column(String(500), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    task = relationship("RageTask", back_populates="photos")
