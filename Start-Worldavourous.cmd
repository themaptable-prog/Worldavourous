@echo off
setlocal
cd /d "%~dp0"
where pwsh.exe >nul 2>&1
if errorlevel 1 (
  powershell.exe -NoLogo -NoProfile -File "%~dp0Setup-Worldavourous.ps1"
) else (
  pwsh.exe -NoLogo -NoProfile -File "%~dp0Setup-Worldavourous.ps1"
)
pause
