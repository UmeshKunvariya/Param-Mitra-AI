from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from config import DATABASE_URL

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    import models  # noqa: F401
    from sqlalchemy import inspect
    inspector = inspect(engine)
    if not inspector.has_table("wellness_signals"):
        Base.metadata.create_all(bind=engine)
    else:
        # If table exists, still try to create other missing tables
        # SQLAlchemy usually handles this, but we'll be explicit if needed
        Base.metadata.create_all(bind=engine)
