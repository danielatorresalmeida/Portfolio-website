@echo off
setlocal
cd /d "%~dp0.."
echo Resume: http://127.0.0.1:12701/resume-site-only/
npm run preview -- --port 12701
