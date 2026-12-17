$ErrorActionPreference = "Stop"

function Test-Command($Name) {
    return $null -ne (Get-Command $Name -ErrorAction SilentlyContinue)
}

$missingTools = @()
if (-not (Test-Command "node") -or -not (Test-Command "npm")) {
    $missingTools += "Node.js LTS"
}
if (-not (Test-Command "py")) {
    $missingTools += "Python 3"
}

if ($missingTools.Count -gt 0) {
    if (-not (Test-Command "winget")) {
        Write-Host "Missing prerequisites: $($missingTools -join ', ')."
        Write-Host "Install Node.js LTS and Python 3 manually, then reopen PowerShell and run this script again."
        exit 1
    }

    if ((-not (Test-Command "node") -or -not (Test-Command "npm")) -and
        (Read-Host "Node.js LTS is required. Install it with winget now? (y/N)") -match "^(y|yes)$") {
        winget install --id OpenJS.NodeJS.LTS --exact --accept-package-agreements --accept-source-agreements
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }

    if (-not (Test-Command "py") -and
        (Read-Host "Python 3 is required. Install it with winget now? (y/N)") -match "^(y|yes)$") {
        winget install --id Python.Python.3.12 --exact --accept-package-agreements --accept-source-agreements
        if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    }

    Write-Host "Prerequisite installation finished. Close and reopen PowerShell, then run ./setup.ps1 again."
    exit 0
}

Write-Host "Installing project dependencies with npm ci..."
npm ci
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Setup complete. Start the app with: npm start"
