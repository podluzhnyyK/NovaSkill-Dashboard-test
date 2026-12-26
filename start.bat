@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the current Node.js LTS version first.
  pause
  exit /b 1
)

if not exist "node_modules\vite" (
  echo Installing project dependencies...
  call npm install
  if errorlevel 1 (
    echo Dependency installation failed. Check your internet connection and npm configuration.
    pause
    exit /b 1
  )
)

echo Starting NovaSkill dashboard...
call npm run dev -- --open
pause
