if (-not (Test-Path "node_modules\electron\dist\electron.exe")) {
    Write-Error "Electron no está instalado. Ejecuta npm install --save-dev electron@latest y vuelve a intentarlo."
    exit 1
}

if (-not (Test-Path ".venv\Scripts\python.exe") -and -not (Get-Command py -ErrorAction SilentlyContinue)) {
    Write-Error "Python no está instalado o no está disponible en PATH. Instala Python 3 y vuelve a intentarlo."
    exit 1
}

npm start
