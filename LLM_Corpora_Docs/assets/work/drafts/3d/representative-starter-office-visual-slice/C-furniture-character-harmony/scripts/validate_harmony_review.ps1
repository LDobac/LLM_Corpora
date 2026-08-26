$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$canonicalPath = 'C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml'
$masterPath = 'C:\Workspace\LLM_Corpora_Docs\assets\work\preproduction-calibration\production-gate-master-handoff_2026-08-16.md'
$expected = [ordered]@{
  canonical = '6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928'
  master = '1235BAB8828C7FBCF403A757E8803FAFE4C442299484C864BDECFD9340EEEA02'
  main_commit = '9182ad9e6097efe89f0bba9c8c21287b11f8b972'
  bridge_bay_work_1x = '5D0B63844A27E0E23CCA7E05C7222428B465953CA55AA779A9DA07A7E84918A2'
  c1_sofa_1x = 'D67A4AECAB2081E1057F489D80DF7E33032C9CFE2711EB513068A9A906F13C13'
  c2_coffee_machine_1x = 'FBF5F61B65CD6487F32C0DE6A88AB77B40F751F95ABA759800F8047077A303C2'
  c3_compact_rack_1x = '1F3E9D0BECCF6B9C1D741E4AC1DF9E904D0FDC7B6D7BFFDA2665AFA30847C000'
}

$layoutPath = Join-Path $root 'data\harmony-layout_r0.json'
$reviewDataPath = Join-Path $root 'data\harmony-validation_r0.json'
$sceneManifestPath = Join-Path $root 'data\harmony-scene-manifest_r0.json'
$layout = Get-Content -LiteralPath $layoutPath -Raw | ConvertFrom-Json
$reviewData = Get-Content -LiteralPath $reviewDataPath -Raw | ConvertFrom-Json
$sceneManifest = Get-Content -LiteralPath $sceneManifestPath -Raw | ConvertFrom-Json

$checks = New-Object System.Collections.Generic.List[object]
function Add-Check([string]$id, [bool]$pass, [object]$actual, [object]$expectedValue) {
  $checks.Add([ordered]@{ id = $id; pass = $pass; actual = $actual; expected = $expectedValue })
}

$canonicalHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $canonicalPath).Hash
$masterHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $masterPath).Hash
$mainCommit = (& git -C 'C:\Workspace\LLM_Corpora' rev-parse HEAD).Trim()
Add-Check 'canonical-r02c01-hash' ($canonicalHash -eq $expected.canonical) $canonicalHash $expected.canonical
Add-Check 'master-handoff-hash' ($masterHash -eq $expected.master) $masterHash $expected.master
Add-Check 'main-commit' ($mainCommit -eq $expected.main_commit) $mainCommit $expected.main_commit

$hashByAsset = @{}
foreach ($asset in $layout.assets) { $hashByAsset[$asset.id] = (Get-FileHash -Algorithm SHA256 -LiteralPath $asset.image).Hash }
Add-Check 'bridge-bay-approved-work-pixel-lock' ($hashByAsset['bridge-bay-work-with-researcher'] -eq $expected.bridge_bay_work_1x) $hashByAsset['bridge-bay-work-with-researcher'] $expected.bridge_bay_work_1x
Add-Check 'c1-approved-runtime-pixel-lock' ($hashByAsset['c1-sofa'] -eq $expected.c1_sofa_1x) $hashByAsset['c1-sofa'] $expected.c1_sofa_1x
Add-Check 'c2-approved-runtime-pixel-lock' ($hashByAsset['c2-coffee-machine'] -eq $expected.c2_coffee_machine_1x) $hashByAsset['c2-coffee-machine'] $expected.c2_coffee_machine_1x
Add-Check 'c3-approved-runtime-pixel-lock' ($hashByAsset['c3-compact-rack'] -eq $expected.c3_compact_rack_1x) $hashByAsset['c3-compact-rack'] $expected.c3_compact_rack_1x
Add-Check 'review-result-pass' ($reviewData.result -eq 'PASS') $reviewData.result 'PASS'
Add-Check 'blocking-zero' ([int]$reviewData.blocking_count -eq 0) $reviewData.blocking_count 0
Add-Check 'r1-not-created' (-not [bool]$reviewData.r1_created) $reviewData.r1_created $false
Add-Check 'blend-scene-source-unchanged' (-not [bool]$sceneManifest.source_geometry_or_material_modified) $sceneManifest.source_geometry_or_material_modified $false
Add-Check 'actual-1x-canvas' (($layout.canvas_pixels_actual_1x -join 'x') -eq '768x432') ($layout.canvas_pixels_actual_1x -join 'x') '768x432'
Add-Check 'tile-basis-64x32' (($layout.tile_basis_pixels_actual_1x -join 'x') -eq '64x32') ($layout.tile_basis_pixels_actual_1x -join 'x') '64x32'

$requiredRelative = @(
  'harmony-review_r0.blend',
  'renders\harmony_r0_body_actual-1x.png',
  'renders\harmony_r0_shadow-preview_actual-1x.png',
  'renders\harmony_r0_review_actual-1x.png',
  'renders\harmony_r0_review_4x-nearest.png',
  'renders\harmony-blend-preview_0001.png',
  'sheets\harmony_r0_actual-1x_vs_4x.png',
  'sheets\harmony_r0_asset-closeups.png',
  'overlays\harmony_r0_footprint-overlay_actual-1x.png',
  'overlays\harmony_r0_origin-depth-overlay_actual-1x.png'
)
foreach ($relative in $requiredRelative) {
  $path = Join-Path $root $relative
  Add-Check "required-output:$relative" (Test-Path -LiteralPath $path -PathType Leaf) (Test-Path -LiteralPath $path -PathType Leaf) $true
}

$r1Files = @(Get-ChildItem -LiteralPath $root -File -Recurse | Where-Object { $_.Name -match '(^|[_-])r1([_.-]|$)' })
Add-Check 'no-r1-artifact' ($r1Files.Count -eq 0) @($r1Files.FullName) @()

$failed = @($checks | Where-Object { -not $_.pass })
$outputs = @()
foreach ($relative in $requiredRelative) {
  $path = Join-Path $root $relative
  if (Test-Path -LiteralPath $path -PathType Leaf) {
    $item = Get-Item -LiteralPath $path
    $outputs += [ordered]@{ path = $item.FullName; bytes = $item.Length; sha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $path).Hash }
  }
}

$result = [ordered]@{
  schema_version = 1
  record_type = 'task-C-furniture-character-harmony-integrity-validation'
  result = if ($failed.Count -eq 0) { 'PASS' } else { 'FAIL' }
  passed = $checks.Count - $failed.Count
  failed = $failed.Count
  total = $checks.Count
  checks = $checks
  outputs = $outputs
  authority_note = 'Source thread and worktree paths are tracking context only, never authority.'
}
$outputPath = Join-Path $root 'data\harmony-integrity-validation_r0.json'
$result | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $outputPath -Encoding utf8
Write-Output "$($result.result): $($result.passed)/$($result.total) checks"
if ($failed.Count -gt 0) { exit 1 }
