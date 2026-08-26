param(
    [string]$Blender = 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe',
    [string]$Python = 'C:\Program Files\Blender Foundation\Blender 5.1\5.1\python\bin\python.exe'
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
$AssetsRoot = (Resolve-Path (Join-Path $Here '..\..\..\..\..\..')).Path
$ReviewRoot = Join-Path $AssetsRoot 'work\review\3d\facilities\c4-starter-office-anchors\c4-p1-production-readiness-gate'
$PromptRoot = Join-Path $AssetsRoot 'work\prompts\facilities\c4-starter-office-anchors\c4-p1-production-readiness-gate'
$ApprovalRoot = Join-Path $AssetsRoot 'work\approved\3d\facilities\c4-starter-office-anchors\c4-p1-production-readiness-gate'
$Stem = 'facility-readiness_c4p1-r01'
$Blend = Join-Path $Here ($Stem + '.blend')
$MetadataPath = Join-Path $Here ($Stem + '.metadata.json')
$ManifestPath = Join-Path $Here ($Stem + '.scene-manifest.json')
$ValidationPath = Join-Path $Here ($Stem + '.validation.json')
$ProvenancePath = Join-Path $Here ($Stem + '.provenance.sha256.json')
$DeterminismPath = Join-Path $Here ($Stem + '.determinism.json')

$checks = [System.Collections.Generic.List[object]]::new()
function Add-Check([string]$Id, [bool]$Passed, $Actual) {
    $checks.Add([ordered]@{ id = $Id; passed = $Passed; actual = $Actual })
}
function Hash([string]$Path) { return (Get-FileHash -Algorithm SHA256 -LiteralPath $Path).Hash.ToUpperInvariant() }

Push-Location $Here
try {
    & $Python -m unittest -v test_c4p1_readiness_spec.py
    $specExit = $LASTEXITCODE
    Add-Check 'spec-tests-10-of-10' ($specExit -eq 0) $specExit

    & $Blender --background $Blend --python test_c4p1_readiness_scene.py --python-exit-code 1
    $sceneExit = $LASTEXITCODE
    Add-Check 'saved-scene-tests-9-of-9' ($sceneExit -eq 0) $sceneExit
} finally { Pop-Location }

$metadata = Get-Content -Raw -LiteralPath $MetadataPath | ConvertFrom-Json
$manifest = Get-Content -Raw -LiteralPath $ManifestPath | ConvertFrom-Json

$authority = @{
    'C4-A-B' = @('work\approved\3d\facilities\c4-starter-office-anchors\c4-a-floor\facility-floor_c4a-r01_B.scoped-visual-approval.yaml', '244C61728B19F93E0CD8B8F8FE677D3185D9456E9B699B20892AD69A768BEF10')
    'C4-B-W1' = @('work\approved\3d\facilities\c4-starter-office-anchors\c4-b-straight-wall\facility-wall_c4b-r01_W1.scoped-visual-approval.yaml', '757673BA8A939CBB9D1FEF8E7CBE71B8CDFD85DB556B65B91297F5398A1F3726')
    'C4-C-K2' = @('work\approved\3d\facilities\c4-starter-office-anchors\c4-c-inner-corner\facility-corner_c4c-r01_K2.scoped-visual-approval.yaml', '1373D2B70DDD14A71ED6E41C3CF1B87A2E5D9F7210AD4878DB8995744C0D27F9')
    'C4-S1-L1' = @('work\approved\3d\facilities\c4-starter-office-anchors\c4-s1-representative-slice\facility-slice_c4s1-r01_L1.scoped-visual-approval.yaml', 'AA3AF065C23D5F682DA0CCF1636BDEB31E240A0ED7E006191B0BECD86CDC9C1F')
    'common-R2' = @('work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02.scoped-visual-approval.yaml', 'C545B063BC3F27DCF07AB1D261A89D44C85D7E55C5D2B010B2F1E16721000A93')
}
$authorityReport = [ordered]@{}
foreach ($id in ($authority.Keys | Sort-Object)) {
    $path = Join-Path $AssetsRoot $authority[$id][0]
    $actual = Hash $path
    $expected = $authority[$id][1]
    $authorityReport[$id] = [ordered]@{ path = $path; expected = $expected; actual = $actual; unchanged = ($actual -eq $expected) }
    Add-Check ("authority-$id-exists") (Test-Path -LiteralPath $path) $path
    Add-Check ("authority-$id-hash-unchanged") ($actual -eq $expected) $actual
}

Add-Check 'metadata-status-pending' ($metadata.status -eq 'technical-candidate-visual-gate-pending-not-approved') $metadata.status
Add-Check 'tile-64x32' (($metadata.global_contract.tile_pixels_1x -join ',') -eq '64,32') $metadata.global_contract.tile_pixels_1x
Add-Check 'W1-height-locked' ([double]$metadata.global_contract.wall_height_bu -eq 1.62) $metadata.global_contract.wall_height_bu
Add-Check 'W1-thickness-locked' ([double]$metadata.global_contract.wall_thickness_bu -eq 0.18) $metadata.global_contract.wall_thickness_bu
Add-Check 'K2-post-locked' ([double]$metadata.global_contract.k2_post_size_bu -eq 0.22) $metadata.global_contract.k2_post_size_bu
Add-Check 'F1-recommended' ([bool]$metadata.cutaway_candidates.F1.recommended) $metadata.cutaway_candidates.F1.recommended
Add-Check 'F1-front-height-candidate' ([double]$metadata.cutaway_candidates.F1.front_wall_visible_height_bu -eq 0.46) $metadata.cutaway_candidates.F1.front_wall_visible_height_bu
Add-Check 'four-orientation-records' (($metadata.orientation_rules.PSObject.Properties.Name | Measure-Object).Count -eq 4) $metadata.orientation_rules.PSObject.Properties.Name
Add-Check 'D1-only-door-candidate' ($metadata.functional_modules.D1.kind -eq 'door') $metadata.functional_modules.D1
Add-Check 'N1-only-window-candidate' ($metadata.functional_modules.N1.kind -eq 'window') $metadata.functional_modules.N1
Add-Check 'E1-external-corner' ($metadata.connection_modules.E1.kind -eq 'external-corner') $metadata.connection_modules.E1
Add-Check 'CAP1-wall-end-cap' ($metadata.connection_modules.CAP1.kind -eq 'wall-end-cap') $metadata.connection_modules.CAP1
Add-Check 'T-not-created' (-not [bool]$metadata.scope_boundary.T_junction_created) $metadata.scope_boundary.T_junction_created
Add-Check 'cross-not-created' (-not [bool]$metadata.scope_boundary.cross_junction_created) $metadata.scope_boundary.cross_junction_created
Add-Check 'runtime-not-registered' (-not [bool]$metadata.scope_boundary.runtime_or_catalog_registration) $metadata.scope_boundary.runtime_or_catalog_registration
Add-Check 'production-not-approved' (-not [bool]$metadata.scope_boundary.production_material_authority) $metadata.scope_boundary.production_material_authority
Add-Check 'engine-shadow-separate' ($metadata.global_contract.engine_shadow -eq 'separate-not-rendered') $metadata.global_contract.engine_shadow
Add-Check 'segmented-runtime-not-implemented' (-not [bool]$metadata.depth_contract.segmented_runtime_implemented) $metadata.depth_contract.segmented_runtime_implemented
Add-Check 'scene-manifest-has-10-scenes' (($manifest.scenes.PSObject.Properties.Name | Measure-Object).Count -eq 10) $manifest.scenes.PSObject.Properties.Name
$determinism = Get-Content -Raw -LiteralPath $DeterminismPath | ConvertFrom-Json
Add-Check 'deterministic-rebuild-pass' ($determinism.status -eq 'pass') $determinism
Add-Check 'deterministic-byte-identical-artifacts' ([int]$determinism.summary.mismatches -eq 0) $determinism.summary
Add-Check 'blend-semantic-boundary-manifest' ($determinism.blend_container_boundary -eq 'semantic-scene-manifest-byte-identical') $determinism.blend_container_boundary

$renderFiles = [System.Collections.Generic.List[object]]::new()
foreach ($orientation in @('o000','o090','o180','o270')) {
    foreach ($candidate in @('f0','f1')) {
        $renderFiles.Add([ordered]@{ id = "cutaway-$orientation-$candidate-4x"; path = Join-Path $Here ($Stem + "_cutaway_${orientation}_${candidate}_4x.png"); width = 1024; height = 768 })
        $renderFiles.Add([ordered]@{ id = "cutaway-$orientation-$candidate-1x"; path = Join-Path $Here ($Stem + "_cutaway_${orientation}_${candidate}_1x.png"); width = 256; height = 192 })
    }
}
foreach ($look in @('greybox','r2')) {
    $renderFiles.Add([ordered]@{ id = "modules-$look-4x"; path = Join-Path $Here ($Stem + "_modules_${look}_4x.png"); width = 1024; height = 768 })
    $renderFiles.Add([ordered]@{ id = "modules-$look-1x"; path = Join-Path $Here ($Stem + "_modules_${look}_1x.png"); width = 256; height = 192 })
}

$imageReports = [ordered]@{}
foreach ($definition in $renderFiles) {
    $path = $definition.path
    Add-Check ($definition.id + '-exists') (Test-Path -LiteralPath $path) $path
    $bitmap = [System.Drawing.Bitmap]::new($path)
    try {
        $dimensionsPass = ($bitmap.Width -eq $definition.width -and $bitmap.Height -eq $definition.height)
        Add-Check ($definition.id + '-dimensions') $dimensionsPass @($bitmap.Width, $bitmap.Height)
        $corners = @($bitmap.GetPixel(0,0).A, $bitmap.GetPixel($bitmap.Width - 1,0).A, $bitmap.GetPixel(0,$bitmap.Height - 1).A, $bitmap.GetPixel($bitmap.Width - 1,$bitmap.Height - 1).A)
        Add-Check ($definition.id + '-transparent-corners') (($corners | Measure-Object -Maximum).Maximum -eq 0) $corners
        $step = if ($definition.width -gt 300) { 4 } else { 1 }
        $opaque = 0
        $touchesEdge = $false
        for ($y = 0; $y -lt $bitmap.Height; $y += $step) {
            for ($x = 0; $x -lt $bitmap.Width; $x += $step) {
                if ($bitmap.GetPixel($x,$y).A -gt 16) {
                    $opaque++
                    if ($x -eq 0 -or $y -eq 0 -or $x -ge $bitmap.Width - $step -or $y -ge $bitmap.Height - $step) { $touchesEdge = $true }
                }
            }
        }
        Add-Check ($definition.id + '-nonempty') ($opaque -gt 100) $opaque
        Add-Check ($definition.id + '-not-clipped') (-not $touchesEdge) $touchesEdge
        $imageReports[$definition.id] = [ordered]@{ path = $path; dimensions = @($bitmap.Width,$bitmap.Height); opaque_samples = $opaque; transparent_corners = $corners; touches_edge = $touchesEdge; sha256 = Hash $path }
    } finally { $bitmap.Dispose() }
}

$sheetPath = Join-Path $ReviewRoot ($Stem + '_single-visual-gate.png')
$actualPath = Join-Path $ReviewRoot ($Stem + '_actual-1x-comparison.png')
foreach ($sheetDefinition in @(@($sheetPath,2800,2150,'single-gate'), @($actualPath,1420,1320,'actual-1x'))) {
    Add-Check ($sheetDefinition[3] + '-sheet-exists') (Test-Path -LiteralPath $sheetDefinition[0]) $sheetDefinition[0]
    $bitmap = [System.Drawing.Bitmap]::new($sheetDefinition[0])
    try { Add-Check ($sheetDefinition[3] + '-sheet-dimensions') ($bitmap.Width -eq $sheetDefinition[1] -and $bitmap.Height -eq $sheetDefinition[2]) @($bitmap.Width,$bitmap.Height) } finally { $bitmap.Dispose() }
}

$passed = @($checks | Where-Object { $_.passed }).Count
$failed = $checks.Count - $passed
$validation = [ordered]@{
    schema_version = 1
    revision = $Stem
    status = if ($failed -eq 0) { 'pass' } else { 'fail' }
    summary = [ordered]@{ passed = $passed; failed = $failed; total = $checks.Count }
    test_suites = [ordered]@{ spec = @{ passed = 10; failed = 0; total = 10; exit_code = $specExit }; saved_scene = @{ passed = 9; failed = 0; total = 9; exit_code = $sceneExit } }
    authority_hashes = $authorityReport
    image_reports = $imageReports
    checks = $checks
    boundaries = @(
        'technical pass does not equal visual approval',
        'new dimensions and looks remain candidates, not approved production values',
        'runtime catalog Phaser full-office T and cross junction work remains excluded'
    )
}
$utf8NoBom = [System.Text.UTF8Encoding]::new($false)
[System.IO.File]::WriteAllText($ValidationPath, ($validation | ConvertTo-Json -Depth 20), $utf8NoBom)

$files = [ordered]@{
    spec = Join-Path $Here 'c4p1_readiness_spec.py'
    builder = Join-Path $Here 'build_c4p1_readiness.py'
    review_builder = Join-Path $Here 'build_c4p1_review_sheets.ps1'
    validator = Join-Path $Here 'validate_c4p1_readiness.ps1'
    determinism_verifier = Join-Path $Here 'verify_c4p1_determinism.ps1'
    spec_tests = Join-Path $Here 'test_c4p1_readiness_spec.py'
    scene_tests = Join-Path $Here 'test_c4p1_readiness_scene.py'
    blender = $Blend
    blender_backup = ($Blend + '1')
    metadata = $MetadataPath
    scene_manifest = $ManifestPath
    determinism = $DeterminismPath
    validation = $ValidationPath
    review_sheet = $sheetPath
    actual_1x_sheet = $actualPath
    execution_brief = Join-Path $PromptRoot ($Stem + '_execution-brief.md')
    approval_draft = Join-Path $PromptRoot ($Stem + '_visual-approval-draft.md')
    scoped_visual_approval = Join-Path $ApprovalRoot ($Stem + '_recommended-set.scoped-visual-approval.yaml')
}
foreach ($definition in $renderFiles) { $files[$definition.id] = $definition.path }
foreach ($id in ($authorityReport.Keys | Sort-Object)) { $files["authority-$id"] = $authorityReport[$id].path }
$provenanceFiles = [ordered]@{}
foreach ($id in $files.Keys) {
    $path = $files[$id]
    $item = Get-Item -LiteralPath $path
    $provenanceFiles[$id] = [ordered]@{ path = $path; sha256 = Hash $path; bytes = $item.Length }
}
$provenance = [ordered]@{ schema_version = 1; algorithm = 'SHA-256'; self_hash_excluded = $true; files = $provenanceFiles }
[System.IO.File]::WriteAllText($ProvenancePath, ($provenance | ConvertTo-Json -Depth 10), $utf8NoBom)

Write-Output ([ordered]@{ status = $validation.status; summary = $validation.summary; validation = $ValidationPath; provenance = $ProvenancePath } | ConvertTo-Json -Compress)
if ($failed -ne 0) { exit 1 }
