. "$PSScriptRoot\_common.ps1"
Assert-VirtualEnvironment

function Stop-ProcessTree {
    param([int] $ProcessId)
    foreach ($child in (Get-CimInstance Win32_Process -Filter "ParentProcessId = $ProcessId")) {
        Stop-ProcessTree -ProcessId $child.ProcessId
    }
    Stop-Process -Id $ProcessId -ErrorAction SilentlyContinue
}

$backend = $null
$frontend = $null
try {
    $backend = Start-Process -FilePath $Python -PassThru -NoNewWindow -WorkingDirectory $Root `
        -ArgumentList '-m', 'uvicorn', 'fraudlens_api.main:app', '--port', '8000', '--reload', '--reload-dir', 'backend', '--reload-dir', 'ml'
    $frontend = Start-Process -FilePath 'npm.cmd' -PassThru -NoNewWindow -WorkingDirectory (Join-Path $Root 'frontend') `
        -ArgumentList 'run', 'dev', '--', '--strictPort'

    Write-Host 'Backend  http://localhost:8000/api/docs'
    Write-Host 'Frontend http://localhost:5173'
    Write-Host 'Press Ctrl+C to stop both.'
    while (-not $backend.HasExited -and -not $frontend.HasExited) {
        Start-Sleep -Seconds 1
    }
    throw 'A development server exited. See its output above.'
}
finally {
    foreach ($process in $backend, $frontend) {
        if ($null -ne $process) {
            Stop-ProcessTree -ProcessId $process.Id
        }
    }
}
