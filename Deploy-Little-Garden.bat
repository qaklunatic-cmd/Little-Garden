@echo off
setlocal
pushd "%~dp0" || exit /b 1
echo Little Garden - Firebase Hosting
echo Website: https://little-garden-fc90e.web.app
where node.exe >nul 2>&1 || goto missing
where firebase.cmd >nul 2>&1 || goto missing
node deploy.cjs
if errorlevel 1 goto failed
echo.
echo Published. Open https://little-garden-fc90e.web.app and press Ctrl+F5.
popd
pause
exit /b 0
:missing
echo Install Node.js LTS, then run npm install -g firebase-tools
:failed
echo Deployment failed. Check the message above. If required, run firebase login
echo with the account that manages little-island-fc90e, then retry.
popd
pause
exit /b 1
