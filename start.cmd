@echo off
setlocal
cd /d "%~dp0"
if not defined PORT set "PORT=8080"
docker compose version >nul 2>&1 || goto local
docker info >nul 2>&1 || goto local
docker compose up --build --wait || goto failed
echo Stop with docker compose down
start "" "http://127.0.0.1:%PORT%/"
exit /b 0

:local
echo Docker Compose unavailable, starting the Python server.
where py >nul 2>&1
if errorlevel 1 (
    python server.py --open
) else (
    py -3 server.py --open
)
if not errorlevel 1 exit /b 0

:failed
pause
exit /b 1
