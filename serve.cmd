@echo off
setlocal
cd /d "%~dp0"
npm run preview -- --port 12701
