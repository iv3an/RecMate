@echo off
cd /d "%~dp0"
call npm install expo@latest || exit /b 1
call npx expo install react react-native expo-sqlite @supabase/supabase-js react-native-url-polyfill || exit /b 1
call npx expo install typescript @types/react --dev || exit /b 1
call npm install supabase --save-dev || exit /b 1
if not exist supabase\ (
  call npx supabase init || exit /b 1
)
call npx plugins add supabase-community/supabase-plugin --yes || exit /b 1
call npm run typecheck || exit /b 1
echo Next, run npx supabase login in this directory.
