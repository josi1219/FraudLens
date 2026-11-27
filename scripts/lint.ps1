[CmdletBinding()]
param(
    [ValidateSet('all', 'ml', 'backend', 'frontend')]
    [string] $Area = 'all'
)

. "$PSScriptRoot\_common.ps1"
if ($Area -ne 'frontend') {
    Assert-VirtualEnvironment
}

foreach ($package in 'ml', 'backend') {
    if ($Area -in 'all', $package) {
        $directory = Join-Path $Root $package
        Invoke-Step "$package ruff check" { & $Python -m ruff check . } -WorkingDirectory $directory
        Invoke-Step "$package ruff format" { & $Python -m ruff format --check . } -WorkingDirectory $directory
        Invoke-Step "$package mypy" { & $Python -m mypy } -WorkingDirectory $directory
    }
}

if ($Area -in 'all', 'frontend') {
    $directory = Join-Path $Root 'frontend'
    Invoke-Step 'frontend eslint' { npm.cmd run lint } -WorkingDirectory $directory
    Invoke-Step 'frontend prettier' { npm.cmd run format:check } -WorkingDirectory $directory
    Invoke-Step 'frontend tsc' { npm.cmd run typecheck } -WorkingDirectory $directory
}

Write-Host 'All checks passed.' -ForegroundColor Green
