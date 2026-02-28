@echo off
echo =========================================
echo Setting up gdg-praxis backend environment
echo =========================================

echo Activating virtual environment...
call venv\Scripts\activate.bat

echo.
echo Installing requirements to venv...
pip install --no-cache-dir -r requirements.txt

echo.
echo Starting FastAPI Server...
python -m uvicorn main:app --reload --port 8000
