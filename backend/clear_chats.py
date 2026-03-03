from database import SessionLocal, init_db
from models import ChatMessage

init_db()
db = SessionLocal()
count = db.query(ChatMessage).delete()
db.commit()
db.close()
print(f"Cleared {count} chat messages!")
