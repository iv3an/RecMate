@echo off
cd /d "%~dp0"
call npx.cmd expo install expo-notifications expo-image-picker expo-haptics expo-splash-screen expo-image-manipulator expo-location
if errorlevel 1 exit /b 1
copy /Y native\Photo.ios.template Photo.ios.ts
copy /Y native\Push.ios.template Push.ios.ts
