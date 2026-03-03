import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

# Database
DATABASE_URL = f"sqlite:///{BASE_DIR / 'param_mitra.db'}"

# ChromaDB
CHROMA_PERSIST_DIR = str(BASE_DIR / "chroma_data")

# Auth
SECRET_KEY = os.getenv("SECRET_KEY", "param-mitra-secret-key-change-in-production-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Gemini
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "AIzaSyA2wzmNY0GCkfn4LxHT1cSIrrSimsdy0BM")
GEMINI_MODEL = "gemini-flash-latest"

# Hugging Face
HF_API_TOKEN = os.getenv("HF_API_TOKEN", "") # Optional: use for higher rate limits
FOOD_RECOGNITION_PROVIDER = os.getenv("FOOD_RECOGNITION_PROVIDER", "huggingface") # Options: gemini, huggingface

# Upload
UPLOAD_DIR = str(BASE_DIR / "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

# Data
NUTRITION_DATA_PATH = str(BASE_DIR / "data" / "indian_food_nutrition.json")
