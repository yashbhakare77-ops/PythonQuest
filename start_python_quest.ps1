# Start PYTHON QUEST (Single Python 3 + Supabase server serving BOTH API & full web app!)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host "Starting Python Quest on http://127.0.0.1:8000/ ..." -ForegroundColor Cyan
Start-Process -FilePath "python" -ArgumentList "`"$root\backend\server.py`"" -WorkingDirectory $root
Start-Sleep -Seconds 2
Start-Process "http://127.0.0.1:8000/"
Write-Host "Opened http://127.0.0.1:8000/ in your default browser." -ForegroundColor Green
