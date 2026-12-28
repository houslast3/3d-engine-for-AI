@echo off
chcp 65001 >nul
title Nexo Studio
cd /d "%~dp0"
if not exist "studio\target\release\nexo-studio.exe" (
  echo  O Nexo Studio ainda nao foi compilado. Rode:  cd studio ^&^& cargo build --release
  pause
  exit /b 1
)
"studio\target\release\nexo-studio.exe" %*
if errorlevel 1 pause
