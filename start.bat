@echo off
echo Starting GlucoGuard AI...
echo --------------------------------

echo [1/2] Launching FastAPI Backend Server...
cd server
start "GlucoGuard AI Backend" /B cmd /c "uvicorn main:app --reload --host 0.0.0.0 --port 8000"
cd ..

echo [2/2] Launching React Client...
cd client
start "GlucoGuard AI Frontend" /B cmd /c "npm run dev"
cd ..

echo --------------------------------
echo Both servers have been started!
echo The Backend API is running on http://localhost:8000
echo The Frontend application should automatically open in your browser shortly (usually http://localhost:5173).
echo Close this window to keep the background servers running, or press any key to stop them all...
pause >nul

echo Stopping all processes...
taskkill /F /IM node.exe /T 2>nul
taskkill /F /IM uvicorn.exe /T 2>nul
taskkill /F /IM python.exe /T 2>nul
echo Done.
