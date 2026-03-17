# 多平台的账户和内容管理系统 - 启动前后端 (Windows PowerShell)
# Usage:
#   powershell -ExecutionPolicy Bypass -File .\start_all.ps1

$ErrorActionPreference = 'Stop'

$here = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $here

$venvPython = Join-Path $here ".venv\Scripts\python.exe"
$backendDir = Join-Path $here "backend"

Write-Host "[矩阵运营系统] Starting backend on http://127.0.0.1:8000 (background, no window) ..." -ForegroundColor Cyan
Start-Process -WindowStyle Hidden -WorkingDirectory $backendDir -FilePath $venvPython -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"

Start-Sleep -Seconds 2
Write-Host "[矩阵运营系统] Starting frontend on http://127.0.0.1:3000 ..." -ForegroundColor Cyan
Start-Process -WindowStyle Normal -FilePath "powershell" -ArgumentList @(
  "-NoProfile",
  "-Command",
  "cd frontend; npm run dev -- --host 0.0.0.0 --port 3000"
)

Write-Host "[矩阵运营系统] Done. Open:" -ForegroundColor Green
Write-Host "  - Frontend: http://127.0.0.1:3000" -ForegroundColor Green
Write-Host "  - Backend : http://127.0.0.1:8000/docs" -ForegroundColor Green
