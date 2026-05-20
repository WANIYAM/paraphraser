@echo off
title Ghostwriter Launcher
echo ===================================================
echo               Ghostwriter Launcher
echo ===================================================
echo.

rem Check for Python
where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python was not found in your PATH.
    echo Please download and install Python 3.7+ from:
    echo https://www.python.org/downloads/
    echo Make sure to check the box "Add Python to PATH".
    echo.
    pause
    exit /b 1
)

rem Setup virtual environment
if not exist ".venv" (
    echo [INFO] Creating Python virtual environment - .venv...
    python -m venv .venv
)

rem Install dependencies
echo [INFO] Installing/verifying dependencies...
.venv\Scripts\pip.exe install -r requirements.txt

rem Run NLTK downloader
echo [INFO] Ensuring synonym databases are downloaded...
.venv\Scripts\python.exe download_nltk.py

rem Open browser
echo [INFO] Opening Ghostwriter in your web browser...
start cmd /c "timeout /t 3 >nul && start http://127.0.0.1:5000"

rem Run Flask
echo [INFO] Starting local server...
.venv\Scripts\python.exe app.py

pause
