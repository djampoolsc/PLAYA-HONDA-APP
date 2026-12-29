[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string]$BackupFile,
    [string]$ContainerName = 'playa-honda-mysql',
    [string]$Database = 'playa_honda_app'
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $BackupFile)) {
    throw "No existe el archivo: $BackupFile"
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Docker no está disponible en PATH.'
}

$confirmation = Read-Host "Esto reemplazará los datos de '$Database'. Escriba RESTORE para continuar"
if ($confirmation -ne 'RESTORE') {
    throw 'Restauración cancelada.'
}

$tempFile = Join-Path ([System.IO.Path]::GetTempPath()) ("playa-honda-" + [guid]::NewGuid() + '.sql')

try {
    if ($BackupFile.EndsWith('.gz', [System.StringComparison]::OrdinalIgnoreCase)) {
        $compressed = [System.IO.File]::OpenRead($BackupFile)
        $decompressed = [System.IO.File]::Create($tempFile)
        $gzip = [System.IO.Compression.GZipStream]::new(
            $compressed,
            [System.IO.Compression.CompressionMode]::Decompress
        )
        $gzip.CopyTo($decompressed)
        $gzip.Dispose()
        $decompressed.Dispose()
        $compressed.Dispose()
    }
    elseif ($BackupFile.EndsWith('.sql', [System.StringComparison]::OrdinalIgnoreCase)) {
        Copy-Item -LiteralPath $BackupFile -Destination $tempFile
    }
    else {
        throw 'Use un archivo .sql o .sql.gz.'
    }

    Get-Content -LiteralPath $tempFile -Raw |
        docker exec -i $ContainerName mysql --default-character-set=utf8mb4 $Database

    Write-Host "Restauración completada en '$Database'."
}
finally {
    Remove-Item -LiteralPath $tempFile -Force -ErrorAction SilentlyContinue
}
