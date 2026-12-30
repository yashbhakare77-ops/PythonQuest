@echo off
title PYTHON QUEST — Arcane RPG Learning Realm
cd /d "%~dp0"

echo.
echo   ======================================================
echo     PYTHON QUEST — Starting Python 3 + Supabase Server
echo   ======================================================
echo.

REM Check if Python Quest server is already running on port 8000
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8000/api/health' -TimeoutSec 1; exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  echo   Server is already running at http://127.0.0.1:8000/
  echo   Opening in your default browser...
  start "" "http://127.0.0.1:8000/"
  exit /b 0
)

REM Build frontend automatically if app\dist\index.html is missing
if not exist "app\dist\index.html" (
  echo   Building React UI for first launch...
  pushd app
  if not exist "node_modules" call npm.cmd install
  call npm.cmd run build
  popd
)

REM Start backend + full web UI in a dedicated server window and open browser
echo   Launching Python Quest on http://127.0.0.1:8000/ ...
start "Python Quest Server" python backend\server.py
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8000/"
echo   Done! Leave the "Python Quest Server" window open while playing.
echo.
