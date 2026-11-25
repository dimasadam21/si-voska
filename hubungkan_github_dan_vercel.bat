@echo off
chcp 65001 >nul
echo ==============================================================================
echo    PENGHUBUNG GITHUB DAN VERCEL - SI VOSKA (SMKN 1 MAGELANG)
echo ==============================================================================
echo.
echo Aplikasi ini akan dihubungkan ke GitHub dan di-hosting permanen di Vercel
echo agar memiliki domain aktif 24 jam nonstop (seperti APK SIIP).
echo.
echo ------------------------------------------------------------------------------
echo LANGKAH 1: Buat Repositori Baru di GitHub (jika belum ada)
echo 1. Buka browser: https://github.com/new
echo 2. Beri nama repositori, misal: SI-VOSKA-SKANISA
echo 3. JANGAN centang 'Add a README file'
echo 4. Klik tombol hijau 'Create repository'
echo ------------------------------------------------------------------------------
echo.
set /p REPO_URL="Masukkan URL Repositori GitHub Anda (contoh: https://github.com/dimasadam21/SI-VOSKA-SKANISA.git): "

if "%REPO_URL%"=="" (
    echo.
    echo [ERROR] URL Repositori tidak boleh kosong!
    pause
    exit /b
)

echo.
echo [1/4] Menyiapkan seluruh berkas Si Voska (DPT 1.789 siswa, Tutorial, Vercel Config)...
git add .

echo.
echo [2/4] Melakukan commit ke Git...
git commit -m "Si Voska siap deploy ke Vercel dan GitHub - DPT 1789 Siswa & Tutorial Bersuara"

echo.
echo [3/4] Menghubungkan ke remote GitHub: %REPO_URL% ...
git remote remove origin >nul 2>&1
git remote add origin %REPO_URL%
git branch -M main

echo.
echo [4/4] Mengunggah (Push) ke GitHub...
git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ==============================================================================
    echo [SUKSES!] Seluruh kode Si Voska telah berhasil diunggah ke GitHub!
    echo ==============================================================================
    echo.
    echo LANGKAH TERAKHIR (DEPLOY KE VERCEL):
    echo 1. Buka browser: https://vercel.com/new
    echo 2. Login dengan akun GitHub Anda (dimasadam21).
    echo 3. Cari repositori Anda (misal: SI-VOSKA-SKANISA) lalu klik 'Import'.
    echo 4. Klik tombol 'Deploy' (Framework: Vite, Build Command: npm run build).
    echo 5. Selesai! Dalam 1 menit, domain permanen Vercel Anda langsung aktif:
    echo    https://si-voska-skanisa.vercel.app (Bisa dibuka kapan saja 24 jam!)
    echo ==============================================================================
) else (
    echo.
    echo [PERHATIAN] Push belum berhasil. Pastikan repositori sudah dibuat di GitHub
    echo dan akun GitHub Anda sudah login pada peramban/Git credential manager.
)

echo.
pause
