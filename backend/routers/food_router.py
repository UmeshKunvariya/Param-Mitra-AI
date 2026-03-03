import os
import uuid
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
from models import User
from auth import get_default_user
from config import UPLOAD_DIR
from food_engine import analyze_food_image

router = APIRouter(prefix="/api/food", tags=["food"])

class Alternative(BaseModel):
    name: str
    reason: str

class FoodAnalysisResponse(BaseModel):
    food_name: str
    calories: int
    macros: dict
    healthy_alternatives: List[Alternative]
    insight: str
    image_url: Optional[str] = None

@router.post("/analyze", response_model=FoodAnalysisResponse)
async def analyze_food(
    file: UploadFile = File(...),
    user: User = Depends(get_default_user),
    db: Session = Depends(get_db),
):
    # Validate file type
    ext = file.filename.lower().split(".")[-1] if file.filename else ""
    if ext not in ("png", "jpg", "jpeg", "webp"):
        raise HTTPException(status_code=400, detail="Only images (PNG, JPG, WEBP) are supported")

    # Save file
    unique_name = f"food_{uuid.uuid4().hex}_{file.filename}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)
    
    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    try:
        # Run AI analysis
        analysis = analyze_food_image(file_path)
        
        if "error" in analysis and analysis["calories"] == 0:
            # If AI failed completely, we still return the structure with error info
            # or we could raise an exception. Let's return the "fallback" result from engine.
            pass
            
        analysis["image_url"] = f"/uploads/{unique_name}"
        return analysis
        
    except Exception as e:
        # Cleanup file on error
        if os.path.exists(file_path):
            os.remove(file_path)
        raise HTTPException(status_code=500, detail=f"Food analysis failed: {str(e)}")

@router.get("/test")
def test_food():
    return {"status": "Food router is active"}
