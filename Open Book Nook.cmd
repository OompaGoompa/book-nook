@echo off
cd /d "%~dp0"
if not exist "dist\index.html" (
  echo Run pnpm install and pnpm build first.
  pause
  exit /b 1
)
python serve.py
if errorlevel 1 pause
