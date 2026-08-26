param(
    [Parameter(Mandatory = $true)]
    [string]$SourceWav,
    [string]$PythonExecutable = 'python'
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$sourcePath = (Resolve-Path -LiteralPath $SourceWav).Path
$expectedSourceSha256 = '7B4F89F93258B4DBFD9E8708A215C691A2EF174B767EA143064C9129ECBC1F9F'
$actualSourceSha256 = (Get-FileHash -LiteralPath $sourcePath -Algorithm SHA256).Hash
if ($actualSourceSha256 -ne $expectedSourceSha256) {
    throw "Singularity source WAV SHA-256 mismatch: $actualSourceSha256"
}

$packageRoot = Join-Path $repoRoot 'public\assets\runtime\audio\third-party\singularity\oga-2023-06-23'
$targetRoot = Join-Path $packageRoot 'runtime-r02'
$sourceManifestPath = Join-Path $packageRoot 'upstream-manifest.json'
$sourceLicensePath = Join-Path $packageRoot 'LICENSE-AUDIO'
if (-not (Test-Path -LiteralPath $sourceManifestPath)) {
    $sourceManifestPath = Join-Path $targetRoot 'upstream-manifest.json'
}
if (-not (Test-Path -LiteralPath $sourceLicensePath)) {
    $sourceLicensePath = Join-Path $targetRoot 'LICENSE-AUDIO'
}
New-Item -ItemType Directory -Force -Path $targetRoot | Out-Null

$oggPath = Join-Path $targetRoot 'singularity-calm.ogg'
$mp3Path = Join-Path $targetRoot 'singularity-calm.mp3'
& ffmpeg -hide_banner -loglevel error -y -fflags +bitexact -i $sourcePath -map_metadata -1 -vn -ar 44100 -ac 2 -c:a libvorbis -q:a 4 -flags:a +bitexact $oggPath
if ($LASTEXITCODE -ne 0) { throw "FFmpeg failed to create $oggPath" }
& $PythonExecutable (Join-Path $PSScriptRoot 'normalize_ogg_container.py') $oggPath --serial 0x4C4C4D02
if ($LASTEXITCODE -ne 0) { throw "Ogg container normalization failed for $oggPath" }
& ffmpeg -hide_banner -loglevel error -y -fflags +bitexact -i $sourcePath -map_metadata -1 -vn -ar 44100 -ac 2 -c:a libmp3lame -b:a 128k -write_xing 1 -flags:a +bitexact $mp3Path
if ($LASTEXITCODE -ne 0) { throw "FFmpeg failed to create $mp3Path" }

$targetLicensePath = Join-Path $targetRoot 'LICENSE-AUDIO'
if ((Resolve-Path -LiteralPath $sourceLicensePath).Path -ne $targetLicensePath) {
    Copy-Item -LiteralPath $sourceLicensePath -Destination $targetLicensePath -Force
}

$manifest = Get-Content -Raw -LiteralPath $sourceManifestPath | ConvertFrom-Json
$manifest.version = 'oga-2023-06-23-runtime-r02'
$manifest.runtime.ogg.path = 'singularity-calm.ogg'
$manifest.runtime.ogg.bytes = (Get-Item -LiteralPath $oggPath).Length
$manifest.runtime.ogg.sha256 = (Get-FileHash -LiteralPath $oggPath -Algorithm SHA256).Hash
$manifest.runtime.ogg.codec = 'Vorbis'
$manifest.runtime.ogg.derived = $true
$manifest.runtime.ogg.derivedFrom = 'singularity_calm.wav'
$manifest.runtime.ogg.encoder = 'FFmpeg/libvorbis'
$manifest.runtime.ogg.options = '-fflags +bitexact -map_metadata -1 -vn -ar 44100 -ac 2 -c:a libvorbis -q:a 4 -flags:a +bitexact'
$manifest.runtime.mp3.path = 'singularity-calm.mp3'
$manifest.runtime.mp3.bytes = (Get-Item -LiteralPath $mp3Path).Length
$manifest.runtime.mp3.sha256 = (Get-FileHash -LiteralPath $mp3Path -Algorithm SHA256).Hash
$manifest.runtime.mp3.codec = 'MP3'
$manifest.runtime.mp3.derived = $true
$manifest.runtime.mp3 | Add-Member -NotePropertyName derivedFrom -NotePropertyValue 'singularity_calm.wav' -Force
$manifest.runtime.mp3 | Add-Member -NotePropertyName encoder -NotePropertyValue 'FFmpeg/libmp3lame' -Force
$manifest.runtime.mp3 | Add-Member -NotePropertyName options -NotePropertyValue '-fflags +bitexact -map_metadata -1 -vn -ar 44100 -ac 2 -c:a libmp3lame -b:a 128k -write_xing 1 -flags:a +bitexact' -Force
$manifest.runtime.mp3.PSObject.Properties.Remove('preservedFrom')
$manifest.source.originals.mp3.PSObject.Properties.Remove('committedAs')
$manifest.source.originals.mp3 | Add-Member -NotePropertyName committed -NotePropertyValue $false -Force
$manifest.source.originals.mp3.PSObject.Properties.Remove('historicalRuntimePath')
$manifest.source.originals.mp3 | Add-Member -NotePropertyName historicalSourceCommit -NotePropertyValue 'cabc0d00eff37770cb5759d36795c33a53ffbdb2' -Force

$manifestJson = $manifest | ConvertTo-Json -Depth 12
$utf8WithoutBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText((Join-Path $targetRoot 'upstream-manifest.json'), $manifestJson + "`n", $utf8WithoutBom)

[pscustomobject]@{
    SourceBytes = (Get-Item -LiteralPath $sourcePath).Length
    OggBytes = (Get-Item -LiteralPath $oggPath).Length
    Mp3Bytes = (Get-Item -LiteralPath $mp3Path).Length
    OggSha256 = (Get-FileHash -LiteralPath $oggPath -Algorithm SHA256).Hash
    Mp3Sha256 = (Get-FileHash -LiteralPath $mp3Path -Algorithm SHA256).Hash
}
