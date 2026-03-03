"""
Single-user auth — no login required.
Always returns the default user (id=1).
"""

from fastapi import Depends
from sqlalchemy.orm import Session
from database import get_db
from models import User

DEFAULT_USER_ID = 1


def get_default_user(db: Session = Depends(get_db)) -> User:
    """Always returns the single default user."""
    user = db.query(User).filter(User.id == DEFAULT_USER_ID).first()
    if not user:
        raise RuntimeError("Default user not found. Make sure the server started correctly.")
    return user
