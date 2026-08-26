Add-Type -AssemblyName System.Drawing

$Root = 'C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\A-office-scene'
$layout = Get-Content -Raw (Join-Path $Root 'starter-office_R1.layout.json') | ConvertFrom-Json
$facilityLayoutPath = Join-Path $Root 'starter-office_R1.facility-layout.json'
$facilityLayout = Get-Content -Raw $facilityLayoutPath | ConvertFrom-Json
$checks = [ordered]@{}
$expectedDimensions = [ordered]@{
    'starter-office_R1_full-wall_actual-1x.png' = @(512, 320)
    'starter-office_R1_cutaway_actual-1x.png' = @(512, 320)
    'starter-office_R1_full-wall_nearest-4x.png' = @(2048, 1280)
    'starter-office_R1_cutaway_nearest-4x.png' = @(2048, 1280)
    'starter-office_R1_footprint-overlay_actual-1x.png' = @(512, 320)
    'starter-office_R1_origin-depth-overlay_actual-1x.png' = @(512, 320)
    'starter-office_R1_asset-closeups_nearest.png' = @(1024, 320)
    'starter-office_R0-R1_cutaway-direct-compare_actual-1x.png' = @(1024, 352)
    'starter-office_R1_full-vs-cutaway_actual-1x.png' = @(1024, 352)
    'starter-office_R1_S2-contact-shadow_separate_actual-1x.png' = @(512, 320)
}

foreach ($entry in $expectedDimensions.GetEnumerator()) {
    $path = Join-Path $Root $entry.Key
    $bitmap = [System.Drawing.Bitmap]::FromFile($path)
    $checks["dimension::$($entry.Key)"] = ($bitmap.Width -eq $entry.Value[0] -and $bitmap.Height -eq $entry.Value[1])
    if ($entry.Key -like '*actual-1x.png' -and $entry.Key -notlike '*overlay*' -and $entry.Key -notlike '*shadow*' -and $entry.Key -notlike '*compare*' -and $entry.Key -notlike '*full-vs*') {
        $checks["transparent-corner::$($entry.Key)"] = ($bitmap.GetPixel(0, 0).A -eq 0)
    }
    $bitmap.Dispose()
}

$checks['layout::revision-r1'] = ($layout.revision -eq 'R1')
$checks['layout::office-7x6'] = ($layout.office_tiles[0] -eq 7 -and $layout.office_tiles[1] -eq 6)
$checks['layout::four-approved-movable-assets'] = ($layout.placements.Count -eq 4)
$checks['camera::64x32-declared'] = ($layout.projection.tile_pixels_1x[0] -eq 64 -and $layout.projection.tile_pixels_1x[1] -eq 32)
$checks['cutaway::ordinary-front-0.46'] = ([Math]::Abs([double]$layout.cutaway.front_ordinary_wall_visible_height_bu - 0.46) -lt 0.000001)
$checks['cutaway::functional-modules-full-height'] = ($layout.cutaway.door_window_corner_endcap_height_policy -eq 'retain-original-height')

$oneTile = $layout.placements | Where-Object { $_.footprint_tiles[0] -eq 1 -and $_.footprint_tiles[1] -eq 1 } | Select-Object -First 1
$xs = @($oneTile.footprint_polygon_px_1x | ForEach-Object { [double]$_[0] })
$ys = @($oneTile.footprint_polygon_px_1x | ForEach-Object { [double]$_[1] })
$pixelWidth = ($xs | Measure-Object -Maximum).Maximum - ($xs | Measure-Object -Minimum).Minimum
$pixelHeight = ($ys | Measure-Object -Maximum).Maximum - ($ys | Measure-Object -Minimum).Minimum
$checks['projection::one-tile-diamond-64x32'] = ([Math]::Abs($pixelWidth - 64.0) -lt 0.01 -and [Math]::Abs($pixelHeight - 32.0) -lt 0.01)

$occupied = @{}
$overlap = $false
foreach ($placement in $layout.placements) {
    $x0 = [int]$placement.tile_origin[0]; $y0 = [int]$placement.tile_origin[1]
    $w = [int]$placement.footprint_tiles[0]; $h = [int]$placement.footprint_tiles[1]
    for ($y = $y0; $y -lt $y0 + $h; $y++) {
        for ($x = $x0; $x -lt $x0 + $w; $x++) {
            $key = "$x,$y"
            if ($occupied.ContainsKey($key)) { $overlap = $true }
            $occupied[$key] = $placement.instance_id
        }
    }
}
$checks['layout::movable-footprints-do-not-overlap'] = (-not $overlap)
$checks['facility-layout::required-output-exists'] = (Test-Path -LiteralPath $facilityLayoutPath -PathType Leaf)
$checks['facility-layout::floor-instance-count-42'] = ($facilityLayout.floor.instance_count -eq 42)
$checks['facility-layout::five-functional-full-height-modules'] = ($facilityLayout.functional_full_height.Count -eq 5)
$checks['facility-layout::cutaway-height-0.46'] = ([Math]::Abs([double]$facilityLayout.front_ordinary_w1.cutaway_variant.visible_height_bu - 0.46) -lt 0.000001)

$failed = @($checks.GetEnumerator() | Where-Object { -not $_.Value })
$files = Get-ChildItem $Root -File | Where-Object { $_.Name -match '^starter-office_(R0|R1).*\.(png|blend|json)$' -and $_.Name -ne 'starter-office_R1.validation.json' } | Sort-Object Name
$hashes = foreach ($file in $files) {
    $hash = Get-FileHash -Algorithm SHA256 -LiteralPath $file.FullName
    [ordered]@{ file = $file.Name; sha256 = $hash.Hash; bytes = $file.Length }
}
$result = [ordered]@{
    schema_version = 1
    revision = 'R1'
    status = $(if ($failed.Count -eq 0) { 'PASS' } else { 'FAIL' })
    passed = $checks.Count - $failed.Count
    failed = $failed.Count
    total = $checks.Count
    checks = $checks
    artifacts = $hashes
}
$result | ConvertTo-Json -Depth 8 | Set-Content -Encoding utf8 (Join-Path $Root 'starter-office_R1.validation.json')
if ($failed.Count -gt 0) {
    $failed | Format-Table -AutoSize
    exit 1
}
Write-Output "PASS $($result.passed)/$($result.total)"
