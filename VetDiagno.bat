@echo off
title VetDiagno - Animal Disease Prediction System
REM VetDiagno - One-Click Launcher

cd /d "%~dp0"

echo.
echo ======================================================
echo   VetDiagno - Starting Application...
echo ======================================================
echo.

REM Check if .venv Python exists
if exist ".venv\Scripts\python.exe" (
    echo [*] Using virtual environment Python
    echo.
    .venv\Scripts\python.exe launcher.py
    if errorlevel 1 (
        echo.
        echo [ERROR] Launcher failed! See error above.
        echo.
    )
) else (
    REM Check if system Python is available
    where python >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] Python is not installed or not in PATH!
        echo Please install Python 3.8+ from https://www.python.org/
        echo.
        pause
        exit /b 1
    )
    echo [*] Using system Python
    echo.
    python launcher.py
    if errorlevel 1 (
        echo.
        echo [ERROR] Launcher failed! See error above.
        echo.
    )
)

echo.
echo Press any key to exit...
pause >nul
