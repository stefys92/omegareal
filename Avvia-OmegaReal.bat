@echo off
setlocal
title La Villa di Sangue - V306 - Server locale
cd /d "%~dp0" || goto missing
if not exist "index.html" goto missing
if not exist "devlan-lighting.mjs" goto missing
where python >nul 2>nul
if errorlevel 1 (
 echo Python non disponibile.
 pause
 exit /b 1
)
echo Lascia aperta questa finestra durante il gioco. Per chiudere premi Ctrl+C.
python -u -c "import http.server as h,webbrowser,secrets,pathlib; H=type('Local306',(h.SimpleHTTPRequestHandler,),{'extensions_map':{**h.SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript'},'end_headers':lambda self:(self.send_header('Cache-Control','no-store'),h.SimpleHTTPRequestHandler.end_headers(self))}); s=h.ThreadingHTTPServer(('127.0.0.1',0),H); url='http://127.0.0.1:'+str(s.server_port)+'/?mode=pc&v=306&refresh='+secrets.token_hex(6); print(pathlib.Path.cwd(),url,sep=chr(10)); webbrowser.open_new_tab(url); s.serve_forever()"
if errorlevel 1 pause
exit /b
:missing
echo Cartella V306 non trovata. Verifica la posizione dei file.
pause
exit /b 1
