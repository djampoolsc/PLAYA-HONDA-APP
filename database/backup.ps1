[CmdletBinding()]
param(
    [string]$OutputDirectory = (Join-Path $PSScriptRoot 'backups'),
    [string]$ContainerName = 'playa-honda-mysql',
    [string]$Database = 'playa_honda_app'
)

$ErrorActionPreference = 'Stop'

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Docker no está disponible en PATH.'
}

New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupPath = Join-Path $OutputDirectory "$Database-$timestamp.sql"
$gzipPath = "$backupPath.gz"

docker exec $ContainerName sh -c "mysqldump --single-transaction --routines --triggers --events --default-character-set=utf8mb4 $Database" |
    Set-Content -Path $backupPath -Encoding utf8

$input = [System.IO.File]::OpenRead($backupPath)
$output = [System.IO.File]::Create($gzipPath)
$gzip = [System.IO.Compression.GZipStream]::new(
    $output,
    [System.IO.Compression.CompressionLevel]::Optimal
)

try {
    $input.CopyTo($gzip)
}
finally {
    $gzip.Dispose()
    $output.Dispose()
    $input.Dispose()
}

Remove-Item -LiteralPath $backupPath

Write-Host "Respaldo creado: $gzipPath"
