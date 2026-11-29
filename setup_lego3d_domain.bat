@echo off
chcp 65001 >nul
title lego3d.com 로컬 도메인 등록기

:: Check Administrator Privileges
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo ========================================================
    echo  [경고] 관리자 권한이 필요합니다!
    echo  이 파일을 마우스 우클릭한 뒤 "관리자 권한으로 실행"을 눌러주세요.
    echo ========================================================
    echo.
    pause
    exit /b 1
)

echo.
echo ========================================================
echo  https://lego3d.com 로컬 도메인을 설정합니다...
echo ========================================================
echo.

set HOSTS_FILE=%SystemRoot%\System32\drivers\etc\hosts

findstr /i "lego3d.com" "%HOSTS_FILE%" >nul
if %errorlevel% neq 0 (
    echo. >> "%HOSTS_FILE%"
    echo # [Brick Studio 3D Local Domain] >> "%HOSTS_FILE%"
    echo 127.0.0.1 lego3d.com >> "%HOSTS_FILE%"
    echo 127.0.0.1 www.lego3d.com >> "%HOSTS_FILE%"
    echo [성공] C:\Windows\System32\drivers\etc\hosts 파일에 lego3d.com 등록 완료!
) else (
    echo [안내] 이미 hosts 파일에 lego3d.com 이 등록되어 있습니다.
)

ipconfig /flushdns >nul
echo.
echo ========================================================
echo  설정이 완료되었습니다!
echo  이제 웹 브라우저 주소창에 아래 주소를 입력하시면 바로 열립니다:
echo  👉 https://lego3d.com
echo ========================================================
echo.
pause
