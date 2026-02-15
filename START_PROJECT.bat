@echo off
REM SAKSHAM Project Launcher - Windows
REM This script starts both frontend and backend services

echo.
echo ============================================
echo   SAKSHAM - Satellite & AI Intelligence
echo   Starting Development Environment
echo ============================================
echo.

REM Check if Node is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Node.js not found. Please install Node.js 16+
    echo Download from: https://nodejs.org
    pause
    exit /b 1
)

REM Check if Python is installed
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo ERROR: Python not found. Please install Python 3.11+
    echo Download from: https://www.python.org
    pause
    exit /b 1
)

echo ✓ Node.js found:
node --version
echo.
echo ✓ Python found:
python --version
echo.

REM Kill existing processes on ports 5173 and 8000
echo Cleaning up old processes...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173') do taskkill /PID %%a /F >nul 2>nul
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :8000') do taskkill /PID %%a /F >nul 2>nul

echo.
echo Starting services...
echo.

REM Start Frontend in new window
echo [1/2] Starting Frontend on http://localhost:5173
call npm install >nul 2>nul
start cmd /k "npm run dev"

REM Wait a bit
timeout /t 2 /nobreak

REM Start Backend in new window
echo [2/2] Starting Backend on http://localhost:8000
start cmd /k "cd backend && python -m venv venv && venv\Scripts\activate && pip install -r requirements.txt && python -m uvicorn app.main:app --reload --port 8000"

echo.
echo ============================================
echo   ✓ Services Starting!
echo ============================================
echo.
echo Frontend:  http://localhost:5173
echo Backend:   http://localhost:8000
echo API Docs:  http://localhost:8000/api/docs
echo Health:    http://localhost:8000/health
echo.
echo Press ENTER to open Frontend in browser...
pause

REM Open frontend in default browser
start http://localhost:5173

echo.
echo Services are running in separate windows.
echo Close any window to stop that service.
echo.
pause
