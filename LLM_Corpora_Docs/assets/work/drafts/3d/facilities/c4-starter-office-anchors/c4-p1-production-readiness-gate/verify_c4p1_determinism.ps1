param(
    [string]$Blender = 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe'
)

$ErrorActionPreference = 'Stop'
$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
$AssetsRoot = (Resolve-Path (Join-Path $Here '..\..\..\..\..\..')).Path
$ReviewRoot = Join-Path $AssetsRoot 'work\review\3d\facilities\c4-starter-office-anchors\c4-p1-production-readiness-gate'
$Stem = 'facility-readiness_c4p1-r01'
$ReportPath = Join-Path $Here ($Stem + '.determinism.json')

function Hash([string]$Path) { return (Get-FileHash -Algorithm SHA256 -LiteralPath $Path).Hash.ToUpperInvariant() }

$paths = [System.Collections.Generic.List[string]]::new()
foreach ($orientation in @('o000','o090','o180','o270')) {
    foreach ($candidate in @('f0','f1')) {
        $paths.Add((Join-Path $Here ($Stem + "_cutaway_${orientation}_${candidate}_4x.png")))
        $paths.Add((Join-Path $Here ($Stem + "_cutaway_${orientation}_${candidate}_1x.png")))
    }
}
foreach ($look in @('greybox','r2')) {
    $paths.Add((Join-Path $Here ($Stem + "_modules_${look}_4x.png")))
    $paths.Add((Join-Path $Here ($Stem + "_modules_${look}_1x.png")))
}
$paths.Add((Join-Path $Here ($Stem + '.metadata.json')))
$paths.Add((Join-Path $Here ($Stem + '.scene-manifest.json')))
$paths.Add((Join-Path $Here ($Stem + '.validation.json')))
$paths.Add((Join-Path $ReviewRoot ($Stem + '_single-visual-gate.png')))
$paths.Add((Join-Path $ReviewRoot ($Stem + '_actual-1x-comparison.png')))

$before = [ordered]@{}
foreach ($path in $paths) { $before[$path] = Hash $path }

Push-Location $Here
try {
    & $Blender --background --python build_c4p1_readiness.py
    if ($LASTEXITCODE -ne 0) { throw "Blender rebuild failed with $LASTEXITCODE" }
    powershell -NoProfile -ExecutionPolicy Bypass -File .\build_c4p1_review_sheets.ps1
    if ($LASTEXITCODE -ne 0) { throw "Review rebuild failed with $LASTEXITCODE" }
} finally { Pop-Location }

$comparisons = [ordered]@{}
$mismatches = 0
foreach ($path in $paths) {
    $after = Hash $path
    $same = $before[$path] -eq $after
    if (-not $same) { $mismatches++ }
    $comparisons[$path] = [ordered]@{ before = $before[$path]; after = $after; byte_identical = $same }
}
$report = [ordered]@{
    schema_version = 1
    revision = $Stem
    status = if ($mismatches -eq 0) { 'pass' } else { 'fail' }
    summary = [ordered]@{ compared = $paths.Count; mismatches = $mismatches }
    blend_container_boundary = 'semantic-scene-manifest-byte-identical'
    note = '.blend ZIP/container bytes may vary by Blender save session; the scene manifest fixes semantic object matrices, dimensions, mesh digests, materials and camera.'
    comparisons = $comparisons
}
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($ReportPath, ($report | ConvertTo-Json -Depth 8), $utf8NoBom)
Write-Output ($report | ConvertTo-Json -Compress)
if ($mismatches -ne 0) { exit 1 }
