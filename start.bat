@echo off
echo ========================================
echo    Khelo Quiz - Interactive Platform
echo ========================================
echo.
echo Starting Khelo Quiz...
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: npm is not installed!
    echo Please install npm with Node.js
    pause
    exit /b 1
)

echo Installing dependencies...
npm install

echo.
echo Starting the server...
echo.
echo The application will be available at:
echo - Frontend: http://localhost:3000
echo - Backend API: http://localhost:5000
echo.
echo Press Ctrl+C to stop the server
echo.

REM Start the development server
npm run dev
