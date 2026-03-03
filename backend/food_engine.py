import google.generativeai as genai
import json
import PIL.Image
import requests
import os
from config import (
    GEMINI_API_KEY, 
    GEMINI_MODEL, 
    FOOD_RECOGNITION_PROVIDER, 
    HF_API_TOKEN,
    NUTRITION_DATA_PATH
)

# Configure Gemini
if GEMINI_API_KEY:
    genai.configure(api_key=GEMINI_API_KEY)

# Local Nutrition Cache
_LOCAL_NUTRITION_DATA = {}
if os.path.exists(NUTRITION_DATA_PATH):
    try:
        with open(NUTRITION_DATA_PATH, "r") as f:
            _LOCAL_NUTRITION_DATA = json.load(f)
    except Exception as e:
        print(f"[FOOD ENGINE] Error loading local nutrition data: {e}")

FOOD_ANALYSIS_PROMPT = """Analyze this food image focusing on Indian cuisine. 
Identify the specific dish, estimate portions/weight, and calculate total calories, protein, carbs, and fats.
Suggest 2-3 healthier Indian alternatives.
Respond ONLY with valid JSON in this exact format:
{
  "food_name": "Name of the dish",
  "calories": 650,
  "macros": {"protein": "30g", "carbs": "75g", "fats": "25g"},
  "confidence": 0.95,
  "healthy_alternatives": [{"name": "Alternative Name", "reason": "Benefit"}],
  "insight": "Health tip."
}
"""

def get_huggingface_identification(image_path: str):
    """Uses HF Inference API for Indian food classification."""
    API_URL = "https://api-inference.huggingface.co/models/dima806/indian_food_image_detection"
    headers = {"Authorization": f"Bearer {HF_API_TOKEN}"} if HF_API_TOKEN else {}
    
    with open(image_path, "rb") as f:
        data = f.read()
    
    try:
        response = requests.post(API_URL, headers=headers, data=data)
        result = response.json()
        
        if isinstance(result, list) and len(result) > 0:
            # Top result
            return result[0]['label'], result[0]['score']
        return "Unknown dish", 0
    except Exception as e:
        print(f"[HF PROVIDER ERROR] {e}")
        return None, 0

def analyze_food_image(image_path: str) -> dict:
    """Entry point for food analysis - delegates to configured provider."""
    
    if FOOD_RECOGNITION_PROVIDER == "huggingface":
        return analyze_with_huggingface(image_path)
    else:
        return analyze_with_gemini(image_path)

def analyze_with_huggingface(image_path: str) -> dict:
    """Hugging Face + Local Data Provider."""
    label, score = get_huggingface_identification(image_path)
    
    if not label or label == "Unknown dish":
        # Fallback to Gemini if HF fails or is unsure
        return analyze_with_gemini(image_path)
        
    # Standardize label (HF labels might be 'Samosa' or 'samosa')
    lookup_label = label.title()
    nutrition = _LOCAL_NUTRITION_DATA.get(lookup_label)
    
    if nutrition:
        return {
            "food_name": label,
            "calories": nutrition["calories"],
            "macros": nutrition["macros"],
            "confidence": score,
            "healthy_alternatives": nutrition["healthy_alternatives"],
            "insight": nutrition["insight"]
        }
    else:
        # If recognized but not in local DB, use Gemini for nutrition calculation only
        # Or return a generalized result
        print(f"[FOOD ENGINE] Recognized {label} but no local nutrition data. Using Gemini as backup.")
        return analyze_with_gemini(image_path)

def analyze_with_gemini(image_path: str) -> dict:
    """Gemini Provider (Multimodal)."""
    try:
        if not GEMINI_API_KEY:
            raise Exception("GEMINI_API_KEY not set")

        img = PIL.Image.open(image_path)
        model = genai.GenerativeModel(model_name=GEMINI_MODEL)
        response = model.generate_content([FOOD_ANALYSIS_PROMPT, img])
        text = response.text.strip()
        
        # Clean up JSON
        if "```json" in text:
            text = text.split("```json")[1].split("```")[0].strip()
        elif "```" in text:
            text = text.split("```")[1].split("```")[0].strip()
        
        result = json.loads(text)
        return result
    except Exception as e:
        print(f"[GEMINI PROVIDER ERROR] {e}")
        return {
            "error": str(e),
            "food_name": "Unknown dish",
            "calories": 0,
            "macros": {"protein": "?", "carbs": "?", "fats": "?"},
            "healthy_alternatives": [],
            "insight": "I couldn't analyze this image."
        }
