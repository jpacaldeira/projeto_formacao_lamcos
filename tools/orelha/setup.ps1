param()

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$python = Get-Command python -ErrorAction Stop
$bootstrap = Join-Path $repoRoot '.orelha\bootstrap'
$venvPath = Join-Path $repoRoot '.orelha\graphify-venv'
$projectPath = Join-Path $PSScriptRoot 'vendor\graphify'

New-Item -ItemType Directory -Force -Path $bootstrap | Out-Null
$existingPythonPath = $env:PYTHONPATH
$env:PYTHONPATH = if ([string]::IsNullOrWhiteSpace($existingPythonPath)) { $bootstrap } else { "$bootstrap$([IO.Path]::PathSeparator)$existingPythonPath" }
$env:UV_PROJECT_ENVIRONMENT = $venvPath

& $python.Source -c 'import uv' 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Host 'Instalando o inicializador uv em .orelha/bootstrap (sem instalação global)...'
  & $python.Source -m pip install --disable-pip-version-check --no-warn-script-location --target $bootstrap uv
  if ($LASTEXITCODE -ne 0) { throw 'Não foi possível instalar uv. Confira a conexão com a internet e tente novamente.' }
}

& $python.Source -m uv --version
Write-Host 'Sincronizando Graphify 0.9.102 e dependências travadas no ambiente local...'
& $python.Source -m uv sync --project $projectPath --frozen --no-dev --python 3.12
if ($LASTEXITCODE -ne 0) { throw 'O setup do Graphify falhou; a API não foi alterada.' }

$venvPython = Join-Path $venvPath 'Scripts\python.exe'
& $venvPython -m graphify --version
if ($LASTEXITCODE -ne 0) { throw 'Graphify foi instalado, mas não iniciou corretamente.' }
Write-Host "Ambiente pronto. Use: $venvPython tools/orelha/review_graphs.py <etapa> --base <commit>"
