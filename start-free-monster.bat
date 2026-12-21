@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Free Monster needs Node.js 18.17 or newer.
  echo Install Node.js from https://nodejs.org and run this file again.
  pause
  exit /b 1
)
call npm run local-app
pause
