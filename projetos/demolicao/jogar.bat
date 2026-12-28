@echo off
chcp 65001 >nul
title Nexo - demolicao
cd /d "%~dp0"
set PORTA=%~1
if "%PORTA%"=="" set PORTA=8090
echo.
echo  demolicao - Nexo
echo.
where node >nul 2>nul
if not errorlevel 1 goto node
where python >nul 2>nul
if not errorlevel 1 goto python
where py >nul 2>nul
if not errorlevel 1 goto py
echo  ERRO: nao encontrei Node.js nem Python.
echo  Instale um deles (nodejs.org ou python.org) e execute jogar.bat de novo.
pause
exit /b 1
:node
node servidor.mjs %PORTA%
goto fim
:python
echo  Abrindo http://127.0.0.1:%PORTA%/ no navegador...
start "" "http://127.0.0.1:%PORTA%/"
python -m http.server %PORTA% --bind 127.0.0.1
goto fim
:py
echo  Abrindo http://127.0.0.1:%PORTA%/ no navegador...
start "" "http://127.0.0.1:%PORTA%/"
py -m http.server %PORTA% --bind 127.0.0.1
:fim
pause
