#!/bin/bash

# SAKSHAM Project Launcher - macOS/Linux
# This script starts both frontend and backend services

echo ""
echo "============================================"
echo "  SAKSHAM - Satellite & AI Intelligence"
echo "  Starting Development Environment"
echo "============================================"
echo ""

# Check if Node is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js not found. Please install Node.js 16+"
    echo "Download from: https://nodejs.org"
    exit 1
fi

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "ERROR: Python not found. Please install Python 3.11+"
    echo "Download from: https://www.python.org"
    exit 1
fi

echo "✓ Node.js found:"
node --version
echo ""
echo "✓ Python found:"
python3 --version
echo ""

# Kill existing processes on ports 5173 and 8000
echo "Cleaning up old processes..."
lsof -ti:5173 | xargs kill -9 2>/dev/null || true
lsof -ti:8000 | xargs kill -9 2>/dev/null || true

echo ""
echo "Starting services..."
echo ""

# Start Frontend in background
echo "[1/2] Starting Frontend on http://localhost:5173"
npm install > /dev/null 2>&1 &
npm run dev &
FRONTEND_PID=$!

# Wait a bit
sleep 2

# Start Backend in background
echo "[2/2] Starting Backend on http://localhost:8000"
(
  cd backend
  python3 -m venv venv
  source venv/bin/activate
  pip install -r requirements.txt > /dev/null 2>&1
  python3 -m uvicorn app.main:app --reload --port 8000
) &
BACKEND_PID=$!

echo ""
echo "============================================"
echo "  ✓ Services Starting!"
echo "============================================"
echo ""
echo "Frontend:  http://localhost:5173"
echo "Backend:   http://localhost:8000"
echo "API Docs:  http://localhost:8000/api/docs"
echo "Health:    http://localhost:8000/health"
echo ""
echo "Frontend PID: $FRONTEND_PID"
echo "Backend PID:  $BACKEND_PID"
echo ""
echo "To stop services, press Ctrl+C"
echo ""

# Wait for both processes
wait $FRONTEND_PID $BACKEND_PID

echo ""
echo "Services stopped."
