[CmdletBinding()]
param(
    [ValidateSet('all', 'ml', 'backend', 'frontend')]
    [string] $Area = 'all'
)

. "$PSScriptRoot\_common.ps1"
if ($Area -ne 'frontend') {
    Assert-VirtualEnvironment
}

# Each Python package is tested from its own directory because the backend tests import `tests.conftest`.
if ($Area -in 'all', 'ml') {
    Invoke-Step 'ml tests' { & $Python -m pytest } -WorkingDirectory (Join-Path $Root 'ml')
}
if ($Area -in 'all', 'backend') {
    Invoke-Step 'backend tests' { & $Python -m pytest } -WorkingDirectory (Join-Path $Root 'backend')
}
if ($Area -in 'all', 'frontend') {
    Invoke-Step 'frontend tests' { npm.cmd test } -WorkingDirectory (Join-Path $Root 'frontend')
}

Write-Host 'All tests passed.' -ForegroundColor Green
