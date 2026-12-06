@echo off
setlocal
 title OmegaReal - Server locale
cd /d "%~dp0"
if not exist "pc\index.html" if exist "omegareal-main\pc\index.html" cd /d "omegareal-main"
if not exist "pc\index.html" (
 echo Cartella del gioco non trovata. Metti questo BAT nella cartella del progetto.
 pause
 exit /b 1
)
where python >nul 2>&1
if errorlevel 1 (
 echo Python non trovato.
 pause
 exit /b 1
)
start "OmegaReal - Server locale" cmd /k "python -m http.server 8000 --bind 127.0.0.1"
timeout /t 2 /nobreak >nul
start "" chrome "http://127.0.0.1:8000/pc/"
if errorlevel 1 start "" "http://127.0.0.1:8000/pc/"
endlocal
