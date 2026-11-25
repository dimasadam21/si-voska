@echo off
echo ========================================================
echo   MENDAFTARKAN DOMAIN LOKAL SI VOSKA PADA KOMPUTER INI
echo ========================================================
echo.

:: Check for administrative rights
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [PERINGATAN] Mohon jalankan file ini dengan cara:
    echo Klik KANAN pada file ini, lalu pilih "Run as Administrator" (Jalankan sebagai Administrator).
    echo.
    pause
    exit /b
)

:: Append sivoska domain to Windows hosts file
findstr /i "sivoska.local" "%windir%\system32\drivers\etc\hosts" >nul
if %errorLevel% equ 0 (
    echo Domain sivoska.local sudah terdaftar di hosts file!
) else (
    echo 127.0.0.1    sivoska.local >> "%windir%\system32\drivers\etc\hosts"
    echo 127.0.0.1    sivoska.id >> "%windir%\system32\drivers\etc\hosts"
    echo 127.0.0.1    sivoska.skanisa.id >> "%windir%\system32\drivers\etc\hosts"
    echo [BERHASIL] Domain sivoska.local dan sivoska.id berhasil didaftarkan!
)

echo.
echo ========================================================
echo Sekarang Anda bisa membuka aplikasi dengan mengetik:
echo http://sivoska.local:5000
echo atau
echo http://sivoska.id:5000
echo ========================================================
echo.
pause
