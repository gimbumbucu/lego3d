@echo off
setlocal
cd /d "%~dp0"

echo ========================================================
echo [1/3] Building production files...
echo ========================================================
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Build failed!
    exit /b %errorlevel%
)

echo.
echo ========================================================
echo [2/3] Pushing to GitHub main branch...
echo ========================================================
git add -A
git commit -m "Update site"
git push origin main

echo.
echo ========================================================
echo [3/3] Deploying to GitHub Pages (gh-pages)...
echo ========================================================
cd dist
if not exist .git (
    git init
    git checkout -b gh-pages
    git remote add origin https://github.com/gimbumbucu/lego3d.git
)
git add -A
git commit -m "Deploy site"
git push -f origin gh-pages
cd ..

echo.
echo ========================================================
echo SUCCESS! Deployed to: https://gimbumbucu.github.io/lego3d/
echo ========================================================
echo.
