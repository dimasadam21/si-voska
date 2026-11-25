@echo off
chcp 65001 >nul
echo ==============================================================================
echo    PENGHUBUNG GITHUB DAN VERCEL - SI VOSKA (SMKN 1 MAGELANG)
echo ==============================================================================
echo.
echo Menghubungkan ke repositori: https://github.com/dimasadam21/si-voska.git
echo.
echo [1/3] Menyiapkan seluruh berkas terbaru...
git add .

echo.
echo [2/3] Melakukan commit ke Git...
git commit -m "Update otomatis Si Voska untuk Vercel" >nul 2>&1

echo.
echo [3/3] Mengunggah (Push) ke GitHub (main)...
git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ==============================================================================
    echo [SUKSES!] Seluruh kode Si Voska telah berhasil diunggah ke GitHub!
    echo Vercel akan otomatis mendeteksi dan memperbarui website dalam beberapa detik.
    echo ==============================================================================
) else (
    echo.
    echo [PERHATIAN] Terjadi kendala saat push ke GitHub.
)

echo.
pause
