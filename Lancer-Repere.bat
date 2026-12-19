@echo off
chcp 65001 >nul
title Repère - serveur local
cd /d "%~dp0"

where py >nul 2>nul
if errorlevel 1 (
  echo Python est introuvable sur cet ordinateur.
  echo Installe Python depuis le Microsoft Store, puis relance ce fichier.
  pause
  exit /b 1
)

echo Démarrage de Repère...
echo Ton navigateur va s'ouvrir sur http://localhost:8000
echo.
echo Laisse cette fenêtre ouverte pendant que tu utilises le site.
echo Pour arrêter Repère, ferme cette fenêtre ou appuie sur Ctrl+C.
echo.

start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 1; Start-Process 'http://localhost:8000'"
py -m http.server 8000

echo.
echo Le serveur Repère est arrêté.
pause
