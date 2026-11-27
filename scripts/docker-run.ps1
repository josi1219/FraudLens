[CmdletBinding()]
param(
    [int] $Port = 8000,
    [string] $Image = 'fraudlens:local',
    [switch] $Detach
)

. "$PSScriptRoot\_common.ps1"

Invoke-Step "Build $Image" { docker build --tag $Image . }

$arguments = @('run', '--rm', '--name', 'fraudlens', '--publish', "${Port}:8000")
if ($Detach) {
    $arguments += '--detach'
}

Write-Host "Starting FraudLens on http://localhost:$Port"
Invoke-Step "Run $Image" { docker @arguments $Image }

if ($Detach) {
    $deadline = (Get-Date).AddSeconds(120)
    $lastError = 'Health endpoint did not return status ok.'
    do {
        try {
            $health = Invoke-RestMethod -Uri "http://localhost:$Port/api/v1/health" -TimeoutSec 5
            if ($health.status -eq 'ok') {
                Write-Host "FraudLens is ready on http://localhost:$Port" -ForegroundColor Green
                return
            }
        }
        catch {
            $lastError = $_
        }
        Start-Sleep -Seconds 2
    } while ((Get-Date) -lt $deadline)
    throw "FraudLens did not become ready. Check 'docker logs fraudlens'. Last error: $lastError"
}
