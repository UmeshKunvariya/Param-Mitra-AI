import google.generativeai as genai
import sys
import os

# Try to load from .env if possible
try:
    from dotenv import load_dotenv
    load_dotenv('o:/fpp/backend/.env')
except:
    pass

api_key = os.getenv("GEMINI_API_KEY", "AIzaSyA2wzmNY0GCkfn4LxHT1cSIrrSimsdy0BM")

print(f"Testing API Key: {api_key[:10]}...")
genai.configure(api_key=api_key)

try:
    model = genai.GenerativeModel('gemini-flash-lite-latest')
    response = model.generate_content("Say hello!")
    print(f"SUCCESS: {response.text}")
except Exception as e:
    print(f"FAILED: {e}")
    sys.exit(1)
