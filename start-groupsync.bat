@echo off
netstat -ano | findstr ":8000 " | findstr "LISTENING" >nul
if errorlevel 1 (
  start "Groupsync Backend" /D "C:\Users\cagat\Desktop\Project\Groupsync\backend" ".venv\Scripts\uvicorn.exe" app.main:app --reload --host 0.0.0.0 --port 8000
)
netstat -ano | findstr ":5173 " | findstr "LISTENING" >nul
if errorlevel 1 (
  start "Groupsync Frontend" /D "C:\Users\cagat\Desktop\Project\Groupsync\frontend" "C:\Program Files\nodejs\node.exe" node_modules\vite\bin\vite.js --host --port 5173
)
timeout /t 4 /nobreak >nul
start "" "C:\Users\cagat\AppData\Local\BraveSoftware\Brave-Browser\Application\brave.exe" "http://localhost:5173/"
