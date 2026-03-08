# Start ContentHub backend + frontend (Windows PowerShell)
# Usage:
#   powershell -ExecutionPolicy Bypass -File .\start_all.ps1

$ErrorActionPreference = 'Stop'

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here

Write-Host "[ContentHub] Starting backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
Start-Process -WindowStyle Normal -FilePath "powershell" -ArgumentList @(
  "-NoProfile",
  "-Command",
  "cd backend; ..\\..\\app\\.venv\\Scripts\\uvicorn app.main:app --host 127.0.0.1 --port 8000"
)

Write-Host "[ContentHub] Starting frontend on http://127.0.0.1:3000 ..." -ForegroundColor Cyan
Start-Process -WindowStyle Normal -FilePath "powershell" -ArgumentList @(
  "-NoProfile",
  "-Command",
  "cd frontend; npm run dev -- --host 127.0.0.1 --port 3000"
)

Write-Host "[ContentHub] Done. Open:" -ForegroundColor Green
Write-Host "  - Frontend: http://127.0.0.1:3000" -ForegroundColor Green
Write-Host "  - Backend : http://127.0.0.1:8000/docs" -ForegroundColor Green
