@echo off
title Si Voska - Auto Git Commit and Push
echo ==============================================================
echo        SI VOSKA - AUTO GIT COMMIT & PUSH OTOMATIS
echo ==============================================================
echo.
echo Memulai watcher otomatis...
echo Setiap kali Anda menyimpan file, perubahan akan otomatis
echo di-commit dan di-push ke remote repository Git/GitHub.
echo.
node scripts/auto-git-push.js
pause
