Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$script:Root = Split-Path -Parent $PSScriptRoot
$script:Python = Join-Path $script:Root '.venv\Scripts\python.exe'
$env:PYTHONUTF8 = '1'

$nodeDir = 'C:\Program Files\nodejs'
if ((Test-Path $nodeDir) -and ($env:PATH -notlike "*$nodeDir*")) {
    $env:PATH = "$nodeDir;$env:PATH"
}

function Invoke-Step {
    param(
        [Parameter(Mandatory)] [string] $Name,
        [Parameter(Mandatory)] [scriptblock] $Command,
        [string] $WorkingDirectory = $script:Root
    )
    Write-Host "==> $Name" -ForegroundColor Cyan
    Push-Location $WorkingDirectory
    try {
        & $Command
        if ($LASTEXITCODE -ne 0) {
            throw "$Name failed with exit code $LASTEXITCODE."
        }
    }
    finally {
        Pop-Location
    }
}

function Assert-VirtualEnvironment {
    if (-not (Test-Path $script:Python)) {
        throw 'The virtual environment is missing. Run scripts\setup.ps1 first.'
    }
}
