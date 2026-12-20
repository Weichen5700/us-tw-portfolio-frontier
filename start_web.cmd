@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

if /i "%~1"=="__delay_open" (
  timeout /t 2 /nobreak >nul
  start "" "%~2"
  exit /b 0
)

set "PAGE=index.html"
set "STATIC_ONLY=0"
set "NO_OPEN=0"
for %%A in (%*) do (
  if /i "%%~A"=="cashflow" set "PAGE=cashflow.html"
  if /i "%%~A"=="taiwan" set "PAGE=taiwan.html"
  if /i "%%~A"=="static" set "STATIC_ONLY=1"
  if /i "%%~A"=="/static" set "STATIC_ONLY=1"
  if /i "%%~A"=="/noopen" set "NO_OPEN=1"
)

set "TARGET_URL=http://localhost:5088/%PAGE%"
if "%PAGE%"=="index.html" set "TARGET_URL=http://localhost:5088/"

if "%STATIC_ONLY%"=="1" goto :open_static

where dotnet >nul 2>nul
if errorlevel 1 (
  echo [INFO] .NET SDK not found. Opening pure static HTML directly...
  goto :open_static
)

netstat -ano | findstr ":5088 " | findstr "LISTENING" >nul 2>nul
if not errorlevel 1 (
  echo [OK] WebDashboard is already running at http://localhost:5088
  echo [OK] Target URL: %TARGET_URL%
  if "%NO_OPEN%"=="0" start "" "%TARGET_URL%"
  goto :end
)

if not exist "src\WebDashboard\bin\Debug\net10.0\WebDashboard.dll" (
  echo [BUILD] Building WebDashboard project...
  dotnet build src\WebDashboard --nologo
  if errorlevel 1 (
    echo [WARN] Build failed. Falling back to static HTML...
    goto :open_static
  )
)

echo ============================================================
echo   US/TW Asset Allocation Lab (http://localhost:5088)
echo   Pages: index.html / cashflow.html / taiwan.html
echo   Press Ctrl+C in this window to stop the web server.
echo ============================================================
if "%NO_OPEN%"=="0" start /b "" "%~f0" __delay_open "%TARGET_URL%"
dotnet run --project src\WebDashboard --no-build
goto :end

:open_static
echo [STATIC] Opening "%~dp0web\%PAGE%"
if "%NO_OPEN%"=="0" start "" "%~dp0web\%PAGE%"

:end
endlocal
