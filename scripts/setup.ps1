[CmdletBinding()]
param(
    [switch] $SkipFrontend
)

. "$PSScriptRoot\_common.ps1"

$expected = (Get-Content (Join-Path $Root '.python-version')).Trim()
$actual = & python -c 'import sys; print(f"{sys.version_info[0]}.{sys.version_info[1]}")'
if ($actual -ne $expected) {
    throw "Python $expected is required, found $actual."
}

if (-not (Test-Path $Python)) {
    Invoke-Step 'Create virtual environment' { python -m venv .venv }
}

Invoke-Step 'Install pinned dependencies' {
    & $Python -m pip install -r ml/requirements.txt -r backend/requirements.txt
}
Invoke-Step 'Install both packages and development tools' {
    & $Python -m pip install -c ml/requirements.txt -c backend/requirements.txt -e './ml[dev]' -e './backend[dev]'
}

if (-not $SkipFrontend) {
    Invoke-Step 'Install frontend packages' { npm.cmd ci } -WorkingDirectory (Join-Path $Root 'frontend')
}

Write-Host 'Setup complete.' -ForegroundColor Green
