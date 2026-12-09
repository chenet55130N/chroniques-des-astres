@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
set "HOST=0.0.0.0"
set "PORT=8787"
if exist "runtime\node.exe" (
  "runtime\node.exe" "multiplayer\server.cjs"
) else (
  node "%~dp0server.cjs"
)
if errorlevel 1 pause
