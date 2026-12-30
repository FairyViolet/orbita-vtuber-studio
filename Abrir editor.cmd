@echo off
cd /d "%~dp0"
title Orbita
where node >nul 2>nul
if errorlevel 1 (
  echo Falta Node.js. Instalalo desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)
node "herramientas\servidor.mjs" --abrir
if errorlevel 1 pause
