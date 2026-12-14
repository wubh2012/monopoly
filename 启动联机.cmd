@echo off
cd /d "%~dp0"
set PORT=39127
node server.js --open
pause

