import google.generativeai as genai
import sys
import os
from dotenv import load_dotenv

load_dotenv('o:/fpp/backend/.env')
api_key = os.getenv("GEMINI_API_KEY")

genai.configure(api_key=api_key)

models_to_try = [
    'gemini-1.5-flash',
    'gemini-1.5-pro',
    'gemini-2.0-flash-lite-001',
    'gemini-flash-lite-latest',
    'gemma-3-27b-it'
]

for model_name in models_to_try:
    print(f"\nTrying model: {model_name}")
    try:
        model = genai.GenerativeModel(model_name)
        response = model.generate_content("Say hello!")
        print(f"SUCCESS with {model_name}: {response.text}")
        break
    except Exception as e:
        print(f"FAILED with {model_name}: {e}")
else:
    print("\nALL MODELS FAILED")
    sys.exit(1)
