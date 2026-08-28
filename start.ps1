# OrbitMind One-Click Startup Script for Windows PowerShell
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "🚀 STARTING ORBITMIND SSA MISSION CONTROL PLATFORM" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# Start FastAPI Backend in background
Write-Host "[1/2] Starting FastAPI Backend on http://localhost:8000..." -ForegroundColor Yellow
$backendProcess = Start-Process -FilePath "python" -ArgumentList "-m uvicorn app.main:app --reload --port 8000" -WorkingDirectory "$PSScriptRoot\backend" -PassThru

Start-Sleep -Seconds 3

# Start React Frontend
Write-Host "[2/2] Launching React 3D Frontend on http://localhost:3000..." -ForegroundColor Green
Set-Location "$PSScriptRoot\frontend"
npm run dev

# Stop processes on exit
Stop-Process -Id $backendProcess.Id -ErrorAction SilentlyContinue
