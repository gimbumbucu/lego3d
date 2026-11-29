@echo off
chcp 65001 >nul
title 브릭 스튜디오 3D - 서버 실행기
cd /d "%~dp0"

echo ========================================================
echo  🧱 브릭 스튜디오 3D 서버를 시작합니다...
echo  접속 주소: https://lego3d.com (또는 https://localhost)
echo ========================================================
echo.

npm run dev
pause
