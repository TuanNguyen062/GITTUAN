@echo off
chcp 65001 >nul
cd /d "%~dp0Nexus_Unified"
if not exist ".venv\Scripts\python.exe" (
  echo Dang tao moi truong ao Python...
  python -m venv .venv
  .venv\Scripts\python.exe -m pip install -r requirements.txt
)
echo Khoi chay Nexus Unified Server tai http://127.0.0.1:8765/
start "" "http://127.0.0.1:8765/"
.venv\Scripts\python.exe server.py
pause
