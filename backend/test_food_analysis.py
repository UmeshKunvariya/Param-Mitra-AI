import os
import sys
import PIL.Image
from dotenv import load_dotenv

# Add backend to path
sys.path.append('o:/fpp/backend')

import config
from food_engine import analyze_food_image
from config import UPLOAD_DIR

def test_recognition(provider=None):
    if provider:
        config.FOOD_RECOGNITION_PROVIDER = provider
        
    print(f"\n--- Testing Food Recognition (Provider: {config.FOOD_RECOGNITION_PROVIDER}) ---")
    
    # Check if there are any images in uploads to test with
    uploads = [f for f in os.listdir(UPLOAD_DIR) if f.startswith("food_")]
    if not uploads:
        print("No uploaded images found to test with. Please upload an image via the UI first.")
        return

    test_image = os.path.join(UPLOAD_DIR, uploads[-1])
    print(f"Testing with image: {test_image}")
    
    try:
        result = analyze_food_image(test_image)
        print("\nAnalysis Result:")
        import json
        print(json.dumps(result, indent=2))
        
        if "error" in result:
            print(f"\nFAILED: {result['error']}")
        else:
            print(f"\nSUCCESS: Identified as {result.get('food_name')} with confidence {result.get('confidence', 'N/A')}")
            
    except Exception as e:
        print(f"\nCRITICAL ERROR: {e}")

if __name__ == "__main__":
    # Test Hugging Face
    test_recognition(provider="huggingface")
    # Test Gemini
    test_recognition(provider="gemini")
