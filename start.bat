@echo off
echo ========================================
echo   Param Mitra AI - Startup Script
echo ========================================
echo.

REM Check for GEMINI_API_KEY
if "%GEMINI_API_KEY%"=="" (
    echo [WARNING] GEMINI_API_KEY is not set!
    echo Set it with: set GEMINI_API_KEY=your-key-here
    echo Get a free key at: https://aistudio.google.com
    echo.
)

echo Starting Backend (FastAPI) on port 8000...
start "Param Mitra Backend" cmd /k "cd /d O:\fpp\backend && venv\Scripts\python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 3 /nobreak > nul

echo Starting Frontend (Vite) on port 5173...
start "Param Mitra Frontend" cmd /k "cd /d O:\fpp\frontend && npx vite --port 5173"

echo.
echo ========================================
echo   Both servers starting!
echo   Frontend: http://localhost:5173
echo   Backend:  http://127.0.0.1:8000
echo   API Docs: http://127.0.0.1:8000/docs
echo ========================================
echo.
echo Press any key to open the app in your browser...
pause > nul
start http://localhost:5173
