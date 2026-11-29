@echo off
chcp 65001 >nul
title 브릭 스튜디오 3D - 자동 배포기
cd /d "%~dp0"

echo ========================================================
echo  🚀 브릭 스튜디오 3D 업데이트 및 웹 배포를 시작합니다...
echo ========================================================
echo.

echo [1/3] 프로덕션 파일 빌드 중...
call npm run build
if %errorlevel% neq 0 (
    echo [오류] 빌드에 실패했습니다.
    pause
    exit /b 1
)

echo.
echo [2/3] 소스 코드 GitHub (main) 업로드 중...
git add -A
git commit -m "Update site: %date% %time%"
git push origin main

echo.
echo [3/3] 웹사이트 배포 (gh-pages) 업로드 중...
cd dist
if not exist .git (
    git init
    git checkout -b gh-pages
    git remote add origin https://github.com/gimbumbucu/lego3d.git
)
git add -A
git commit -m "Deploy site: %date% %time%"
git push -f origin gh-pages
cd ..

echo.
echo ========================================================
echo  ✨ 배포가 성공적으로 완료되었습니다!
echo  👉 https://gimbumbucu.github.io/lego3d/
echo ========================================================
echo.
pause
