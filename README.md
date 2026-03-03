# Param Mitra AI 🤖💜

> **Your True Friend AI** — Not a generic assistant, but a friend who actually knows you.

## 🚀 Quick Start

### 1. Set your Gemini API Key
```bash
# Windows Command Prompt
set GEMINI_API_KEY=your-key-here

# Or PowerShell
$env:GEMINI_API_KEY="your-key-here"
```
Get a **free** key at [aistudio.google.com](https://aistudio.google.com)

### 2. Start the app
**Option A: One-click** — Double-click `start.bat`

**Option B: Manual**
```bash
# Terminal 1 - Backend
cd backend
venv\Scripts\python -m uvicorn main:app --reload --port 8000

# Terminal 2 - Frontend  
cd frontend
npx vite --port 5173
```

### 3. Open [http://localhost:5173](http://localhost:5173)

---

## 🧠 Features

| Feature | Description |
|---------|-------------|
| **Multi-User Auth** | JWT-based signup/login, each user has isolated data |
| **Deep Onboarding** | 6-step form: name, interests, goals, fears, close people, medical info |
| **True Friend AI** | Gemini-powered with custom "True Friend" persona — actionable advice, no generic sympathy |
| **RAG Pipeline** | Upload PDFs/images → vectorized with Gemini embeddings → queried during chat |
| **Diverse Responses** | 8 response styles rotated randomly + varied temperature to ensure unique replies |
| **Chat Learning** | Analyzes your chat patterns and adapts over time |
| **Feedback Loop** | 👍/👎 on responses → AI adjusts approach based on your preferences |
| **Animated UI** | Framer Motion animations, glassmorphism, floating particles, animated mascot |

---

## 📁 Project Structure

```
O:\fpp\
├── start.bat              # One-click startup
├── backend/
│   ├── main.py            # FastAPI entry point
│   ├── config.py          # App configuration
│   ├── database.py        # SQLite setup
│   ├── models.py          # User, Profile, Chat, Document models
│   ├── auth.py            # JWT authentication
│   ├── ai_engine.py       # Gemini AI with True Friend persona
│   ├── rag_engine.py      # PDF/Image → vector store → search
│   ├── requirements.txt   # Python dependencies
│   └── routers/
│       ├── auth_router.py
│       ├── profile_router.py
│       ├── chat_router.py
│       └── documents_router.py
└── frontend/
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css          # Design system
        ├── api/client.js      # Axios + JWT
        ├── context/AuthContext.jsx
        ├── pages/
        │   ├── Login.jsx      # Animated login/signup
        │   ├── Onboarding.jsx # 6-step personal data form
        │   └── Chat.jsx       # Main chat interface
        └── components/
            ├── Mascot.jsx     # Animated character
            └── FloatingParticles.jsx
```

---

## 🔧 Tech Stack

- **Frontend**: React 18 + Vite + Tailwind CSS v4 + Framer Motion
- **Backend**: FastAPI + SQLAlchemy + SQLite
- **AI**: Google Gemini 2.0 Flash
- **RAG**: PyMuPDF (PDF) + pytesseract (OCR) + Gemini Embeddings + numpy cosine similarity
- **Auth**: JWT (python-jose) + bcrypt

---

## 📱 Future Scaling (iOS/Android)

The backend is a **REST API** — ready for mobile clients:
- Use React Native or Flutter to build mobile apps
- Point the mobile app to the same `/api/*` endpoints
- Add push notifications for chat updates
- Deploy backend to cloud (AWS/GCP/Azure) for production
