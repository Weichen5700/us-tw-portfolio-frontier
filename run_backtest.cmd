@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"

set "NO_PAUSE=0"
if /i "%~1"=="/nopause" set "NO_PAUSE=1"
if /i "%~1"=="--nopause" set "NO_PAUSE=1"

where dotnet >nul 2>nul
if errorlevel 1 (
  echo [ERROR] .NET SDK dotnet command is required to run PortfolioEngine in CMD.
  echo Please install .NET 10 SDK or open web\index.html directly.
  if "%NO_PAUSE%"=="0" pause
  exit /b 1
)

echo ============================================================
echo   Running PortfolioEngine Backtest Matrix and Frontier
echo ============================================================
dotnet run --project src\PortfolioEngine --nologo
set "RC=%errorlevel%"
echo.
if "%RC%"=="0" (
  echo [DONE] Results exported to output\ and web\data\*.js
) else (
  echo [FAIL] PortfolioEngine exited with code %RC%
)
if "%NO_PAUSE%"=="0" pause
endlocal & exit /b %RC%
