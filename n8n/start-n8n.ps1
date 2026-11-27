$ErrorActionPreference = "Stop"

# Run an isolated local n8n instance without changing any existing n8n data.
# Keep it bound to this PC only; the workflow calls Mail Assistant over localhost.
$n8nDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$env:N8N_HOST = "127.0.0.1"
$env:N8N_PORT = "5680"
$env:N8N_PROTOCOL = "http"
$env:N8N_SECURE_COOKIE = "false"
$env:N8N_USER_FOLDER = Join-Path $n8nDirectory ".data"

$nodeVersionText = (& node --version 2>$null)
if ($nodeVersionText -notmatch '^v?(\d+)\.(\d+)\.') {
    Write-Error "Node.js was not found. Install Node.js 20.19 through 24.x before starting n8n."
    exit 1
}
$nodeMajor = [int]$Matches[1]
$nodeMinor = [int]$Matches[2]
if ($nodeMajor -lt 20 -or ($nodeMajor -eq 20 -and $nodeMinor -lt 19) -or $nodeMajor -gt 24) {
    Write-Error "This n8n version needs Node.js 20.19 through 24.x. Current version: $nodeVersionText. Install Node.js 24.x, open a new PowerShell window, then retry."
    exit 1
}

$n8nCommand = Join-Path $n8nDirectory "local\node_modules\.bin\n8n.cmd"
if (-not (Test-Path -LiteralPath $n8nCommand)) {
    Write-Error "n8n is not installed in n8n\local yet. Run: npm install --prefix .\local n8n@2.49.7"
    exit 1
}

& $n8nCommand start
