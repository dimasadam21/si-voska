@echo off
title Si Voska - Public Cloudflare Online
echo ==============================================================
echo        SI VOSKA - SISTEM VOTING ELEKTRONIK SKANISA
echo              SMK NEGERI 1 MAGELANG (ONLINE)
echo ==============================================================
echo.
echo Menghubungkan Si Voska ke Cloudflare Tunnel (Tanpa Password)...
echo Siapapun dapat mengakses bilik suara dari HP / Komputer / Tablet.
echo.
.\cloudflared.exe tunnel --url http://localhost:5000
pause
