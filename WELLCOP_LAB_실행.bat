@echo off
chcp 65001 >nul
title WELLCOP LAB 로컬 실행
cd /d "%~dp0"

echo ============================================
echo   WELLCOP LAB - 로컬 실행 (Windows)
echo ============================================
echo.
echo 브라우저에서 http://localhost:8765/ 를 엽니다.
echo 이 창을 닫으면 서버가 꺼집니다.
echo.

start "" http://localhost:8765/

py -3 -m http.server 8765
if errorlevel 1 python -m http.server 8765
if errorlevel 1 (
  echo.
  echo Python(py 또는 python)을 찾지 못해 로컬 서버를 열지 못했습니다.
  echo - Python 설치: https://www.python.org/downloads/  (설치 시 "Add python.exe to PATH" 체크)
  echo - 급하면 index.html 을 직접 더블클릭하세요. 3D 미니월드만 보이지 않고 나머지는 그대로 동작합니다.
  echo.
  pause
)
