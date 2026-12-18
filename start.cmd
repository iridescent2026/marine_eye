@echo off
cd /d "%~dp0"
start "Marine Eye API" ".venv\Scripts\python.exe" -m uvicorn backend.main:app --host 127.0.0.1 --port 5002
cd frontend
node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort --open
