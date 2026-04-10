@echo off
cd /d "%~dp0"
echo Starting SmartGate on http://127.0.0.1:5500
node local-server.js
