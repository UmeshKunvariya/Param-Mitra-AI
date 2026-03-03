"""
Param Mitra AI — Backend Entry Point
FastAPI server with CORS, routers, and startup events.
Single-user mode — no login required.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import init_db, SessionLocal
from routers import profile_router, chat_router, documents_router, wellness_router, rage_router, food_router
from fastapi.staticfiles import StaticFiles
import os
from config import UPLOAD_DIR

app = FastAPI(
    title="Param Mitra AI",
    description="Your True Friend AI — Personalized, Actionable, Real.",
    version="1.0.0",
)

# CORS for frontend
# Add production frontend URLs via CORS_ORIGINS env var (comma-separated)
_default_origins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:5174",
    "http://127.0.0.1:5175",
]
_extra_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_default_origins + _extra_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers (no auth router needed)
app.include_router(profile_router.router)
app.include_router(chat_router.router)
app.include_router(documents_router.router)
app.include_router(wellness_router.router)
app.include_router(rage_router.router)
app.include_router(food_router.router)

# Serve uploads directory
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


def _ensure_default_user():
    """Create the default single user and profile if they don't exist."""
    from models import User, UserProfile

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == 1).first()
        if not user:
            user = User(
                id=1,
                username="Param",
                email="param@mitra.ai",
                hashed_password="single-user-no-password",
            )
            db.add(user)
            db.commit()
            db.refresh(user)
            print("[OK] Default user created")

        profile = db.query(UserProfile).filter(UserProfile.user_id == 1).first()
        if not profile:
            profile = UserProfile(user_id=1)
            db.add(profile)
            db.commit()
            print("[OK] Default profile created")

        print("[OK] Default user ensured (id=1)")
    finally:
        db.close()


@app.on_event("startup")
def on_startup():
    init_db()
    _ensure_default_user()
    print("[OK] Param Mitra AI Backend is LIVE!")
    print("[OK] Database initialized")
    print("[OK] AI Engine ready")


@app.get("/")
def root():
    return {
        "message": "Param Mitra AI — Backend API",
        "docs": "/docs",
        "status": "running",
    }


@app.get("/health")
def health():
    return {"status": "healthy"}
