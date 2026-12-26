@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is needed for the live preview. You can also open index.html directly.
  pause
  exit /b 1
)
start "" http://127.0.0.1:5187/
node preview.cjs
pause
