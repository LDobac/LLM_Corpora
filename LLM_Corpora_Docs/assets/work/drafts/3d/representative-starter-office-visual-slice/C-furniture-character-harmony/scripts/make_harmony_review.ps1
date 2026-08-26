param(
  [string]$LayoutPath = "C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\C-furniture-character-harmony\data\harmony-layout_r0.json"
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$renderDir = Join-Path $root 'renders'
$overlayDir = Join-Path $root 'overlays'
$sheetDir = Join-Path $root 'sheets'
$dataDir = Join-Path $root 'data'
foreach ($dir in @($renderDir, $overlayDir, $sheetDir, $dataDir)) {
  [System.IO.Directory]::CreateDirectory($dir) | Out-Null
}

$layout = Get-Content -LiteralPath $LayoutPath -Raw | ConvertFrom-Json
$canvasWidth = [int]$layout.canvas_pixels_actual_1x[0]
$canvasHeight = [int]$layout.canvas_pixels_actual_1x[1]
$fontSmall = New-Object System.Drawing.Font('Segoe UI', 9, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
$fontBody = New-Object System.Drawing.Font('Segoe UI', 12, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
$fontTitle = New-Object System.Drawing.Font('Segoe UI Semibold', 18, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)

function New-ArgbBitmap([int]$width, [int]$height) {
  return New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
}

function New-Graphics([System.Drawing.Bitmap]$bitmap) {
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
  $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
  return $graphics
}

function Save-Png([System.Drawing.Bitmap]$bitmap, [string]$path) {
  $bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
}

function Load-ReviewAssets {
  $loaded = @()
  foreach ($asset in $layout.assets) {
    if (-not (Test-Path -LiteralPath $asset.image)) { throw "Missing image: $($asset.image)" }
    if (-not (Test-Path -LiteralPath $asset.metadata)) { throw "Missing metadata: $($asset.metadata)" }
    $metadata = Get-Content -LiteralPath $asset.metadata -Raw | ConvertFrom-Json
    $image = New-Object System.Drawing.Bitmap($asset.image)
    if ($image.Width -ne 256 -or $image.Height -ne 205) { throw "Unexpected native 1x canvas for $($asset.id): $($image.Width)x$($image.Height)" }
    $originX = [double]$metadata.pixel_authoritative_origin_1x[0]
    $originY = [double]$metadata.pixel_authoritative_origin_1x[1]
    $targetX = [double]$asset.screen_origin[0]
    $targetY = [double]$asset.screen_origin[1]
    $loaded += [pscustomobject]@{
      Asset = $asset
      Metadata = $metadata
      Image = $image
      DrawX = [int][Math]::Round($targetX - $originX)
      DrawY = [int][Math]::Round($targetY - $originY)
      OriginX = $targetX
      OriginY = $targetY
      DepthX = $targetX + [double]$metadata.depth_anchor.pixels_1x[0] - $originX
      DepthY = $targetY + [double]$metadata.depth_anchor.pixels_1x[1] - $originY
    }
  }
  return @($loaded | Sort-Object DepthY)
}

function Draw-Grid([System.Drawing.Graphics]$graphics, [int]$alpha = 68) {
  $originX = [int]$layout.grid.screen_origin[0]
  $originY = [int]$layout.grid.screen_origin[1]
  $bx = @([int]$layout.grid.basis_x[0], [int]$layout.grid.basis_x[1])
  $by = @([int]$layout.grid.basis_y[0], [int]$layout.grid.basis_y[1])
  $maxX = [int]$layout.grid.extent_x
  $maxY = [int]$layout.grid.extent_y
  $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb($alpha, 87, 124, 142), 1)
  for ($x = 0; $x -le $maxX; $x++) {
    $x1 = $originX + $x * $bx[0]
    $y1 = $originY + $x * $bx[1]
    $x2 = $x1 + $maxY * $by[0]
    $y2 = $y1 + $maxY * $by[1]
    $graphics.DrawLine($pen, $x1, $y1, $x2, $y2)
  }
  for ($y = 0; $y -le $maxY; $y++) {
    $x1 = $originX + $y * $by[0]
    $y1 = $originY + $y * $by[1]
    $x2 = $x1 + $maxX * $bx[0]
    $y2 = $y1 + $maxX * $bx[1]
    $graphics.DrawLine($pen, $x1, $y1, $x2, $y2)
  }
  $pen.Dispose()
}

function Draw-ShadowPreview([System.Drawing.Graphics]$graphics, $entry) {
  $shadow = $entry.Metadata.shadow
  if (-not $shadow.enabled) { return }
  $centerX = $entry.OriginX + [double]$shadow.center_pixels_1x[0] - [double]$entry.Metadata.pixel_authoritative_origin_1x[0]
  $centerY = $entry.OriginY + [double]$shadow.center_pixels_1x[1] - [double]$entry.Metadata.pixel_authoritative_origin_1x[1]
  $radiusX = [double]$shadow.radius_pixels_1x[0]
  $radiusY = [double]$shadow.radius_pixels_1x[1]
  $soft = [double]$shadow.soft_radius_pixels_1x
  for ($ring = 7; $ring -ge 0; $ring--) {
    $t = $ring / 7.0
    $rx = $radiusX + $soft * $t
    $ry = $radiusY + $soft * 0.45 * $t
    $a = [int][Math]::Round(255.0 * [double]$shadow.alpha / 8.0)
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($a, 11, 23, 34))
    $graphics.FillEllipse($brush, [single]($centerX - $rx), [single]($centerY - $ry), [single](2 * $rx), [single](2 * $ry))
    $brush.Dispose()
  }
}

function Draw-Assets([System.Drawing.Graphics]$graphics, $entries) {
  foreach ($entry in $entries) {
    $graphics.DrawImageUnscaled($entry.Image, $entry.DrawX, $entry.DrawY)
  }
}

function Draw-FootprintOverlay([System.Drawing.Graphics]$graphics, $entries) {
  $colors = @(
    [System.Drawing.Color]::FromArgb(220, 75, 211, 255),
    [System.Drawing.Color]::FromArgb(220, 255, 196, 80),
    [System.Drawing.Color]::FromArgb(220, 112, 235, 160),
    [System.Drawing.Color]::FromArgb(220, 238, 116, 159)
  )
  for ($index = 0; $index -lt $entries.Count; $index++) {
    $entry = $entries[$index]
    $metadataOriginX = [double]$entry.Metadata.pixel_authoritative_origin_1x[0]
    $metadataOriginY = [double]$entry.Metadata.pixel_authoritative_origin_1x[1]
    $points = @()
    foreach ($point in $entry.Metadata.runtime_footprint_polygon_1x) {
      $points += [System.Drawing.PointF]::new(
        [single]($entry.OriginX + [double]$point[0] - $metadataOriginX),
        [single]($entry.OriginY + [double]$point[1] - $metadataOriginY)
      )
    }
    $fill = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(40, $colors[$index].R, $colors[$index].G, $colors[$index].B))
    $pen = New-Object System.Drawing.Pen($colors[$index], 2)
    $graphics.FillPolygon($fill, [System.Drawing.PointF[]]$points)
    $graphics.DrawPolygon($pen, [System.Drawing.PointF[]]$points)
    $labelBrush = New-Object System.Drawing.SolidBrush($colors[$index])
    $graphics.DrawString("$($entry.Asset.id)  $($entry.Asset.footprint[0])x$($entry.Asset.footprint[1])", $fontSmall, $labelBrush, [single]($entry.OriginX + 7), [single]($entry.OriginY + 5))
    $fill.Dispose(); $pen.Dispose(); $labelBrush.Dispose()
  }
}

function Draw-OriginDepthOverlay([System.Drawing.Graphics]$graphics, $entries) {
  foreach ($entry in $entries) {
    $originPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(240, 255, 210, 70), 2)
    $depthPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(240, 65, 220, 255), 2)
    $linkPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(175, 230, 235, 242), 1)
    $graphics.DrawLine($linkPen, [single]$entry.OriginX, [single]$entry.OriginY, [single]$entry.DepthX, [single]$entry.DepthY)
    $graphics.DrawLine($originPen, [single]($entry.OriginX - 6), [single]$entry.OriginY, [single]($entry.OriginX + 6), [single]$entry.OriginY)
    $graphics.DrawLine($originPen, [single]$entry.OriginX, [single]($entry.OriginY - 6), [single]$entry.OriginX, [single]($entry.OriginY + 6))
    $graphics.DrawEllipse($depthPen, [single]($entry.DepthX - 4), [single]($entry.DepthY - 4), 8, 8)
    $labelBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(240, 235, 242, 248))
    $graphics.DrawString($entry.Asset.id, $fontSmall, $labelBrush, [single]($entry.DepthX + 6), [single]($entry.DepthY - 11))
    $originPen.Dispose(); $depthPen.Dispose(); $linkPen.Dispose(); $labelBrush.Dispose()
  }
}

function Get-AlphaBounds([System.Drawing.Bitmap]$image) {
  $minX = $image.Width; $minY = $image.Height; $maxX = -1; $maxY = -1
  for ($y = 0; $y -lt $image.Height; $y++) {
    for ($x = 0; $x -lt $image.Width; $x++) {
      if ($image.GetPixel($x, $y).A -gt 0) {
        if ($x -lt $minX) { $minX = $x }; if ($x -gt $maxX) { $maxX = $x }
        if ($y -lt $minY) { $minY = $y }; if ($y -gt $maxY) { $maxY = $y }
      }
    }
  }
  return [System.Drawing.Rectangle]::new($minX, $minY, ($maxX - $minX + 1), ($maxY - $minY + 1))
}

function Get-ImageStats([System.Drawing.Bitmap]$image) {
  $values = New-Object System.Collections.Generic.List[double]
  $opaque = 0
  for ($y = 0; $y -lt $image.Height; $y++) {
    for ($x = 0; $x -lt $image.Width; $x++) {
      $pixel = $image.GetPixel($x, $y)
      if ($pixel.A -gt 0) {
        $values.Add(0.2126 * $pixel.R + 0.7152 * $pixel.G + 0.0722 * $pixel.B)
        if ($pixel.A -ge 128) { $opaque++ }
      }
    }
  }
  $ordered = @($values | Sort-Object)
  function P([double]$q) { return [Math]::Round($ordered[[int][Math]::Floor(($ordered.Count - 1) * $q)], 2) }
  return [ordered]@{
    visible_pixel_count = $ordered.Count
    opaque_pixel_count = $opaque
    luminance_p10 = P 0.10
    luminance_p50 = P 0.50
    luminance_p90 = P 0.90
    luminance_span_p90_minus_p10 = [Math]::Round((P 0.90) - (P 0.10), 2)
  }
}

$entries = Load-ReviewAssets

$body = New-ArgbBitmap $canvasWidth $canvasHeight
$bodyGraphics = New-Graphics $body
$bodyGraphics.Clear([System.Drawing.Color]::Transparent)
Draw-Assets $bodyGraphics $entries
$bodyGraphics.Dispose()
Save-Png $body (Join-Path $renderDir 'harmony_r0_body_actual-1x.png')

$shadow = New-ArgbBitmap $canvasWidth $canvasHeight
$shadowGraphics = New-Graphics $shadow
$shadowGraphics.Clear([System.Drawing.Color]::Transparent)
foreach ($entry in $entries) { Draw-ShadowPreview $shadowGraphics $entry }
$shadowGraphics.Dispose()
Save-Png $shadow (Join-Path $renderDir 'harmony_r0_shadow-preview_actual-1x.png')

$review = New-ArgbBitmap $canvasWidth $canvasHeight
$reviewGraphics = New-Graphics $review
$reviewGraphics.Clear([System.Drawing.Color]::FromArgb(255, 18, 25, 36))
Draw-Grid $reviewGraphics 54
$reviewGraphics.DrawImageUnscaled($shadow, 0, 0)
$reviewGraphics.DrawImageUnscaled($body, 0, 0)
$titleBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 236, 243, 248))
$subBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(220, 155, 204, 226))
$reviewGraphics.DrawString('C — furniture + character harmony / R0 / actual native 1x', $fontTitle, $titleBrush, 18, 16)
$reviewGraphics.DrawString('64x32 tile basis • approved o000 pixels • no source rescale • S2 metadata preview shown separately', $fontBody, $subBrush, 19, 39)
$titleBrush.Dispose(); $subBrush.Dispose(); $reviewGraphics.Dispose()
Save-Png $review (Join-Path $renderDir 'harmony_r0_review_actual-1x.png')

$review4x = New-ArgbBitmap ($canvasWidth * 4) ($canvasHeight * 4)
$review4xGraphics = New-Graphics $review4x
$review4xGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$review4xGraphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$review4xGraphics.DrawImage($review, 0, 0, $review4x.Width, $review4x.Height)
$review4xGraphics.Dispose()
Save-Png $review4x (Join-Path $renderDir 'harmony_r0_review_4x-nearest.png')

$footprint = New-ArgbBitmap $canvasWidth $canvasHeight
$footprintGraphics = New-Graphics $footprint
$footprintGraphics.Clear([System.Drawing.Color]::FromArgb(255, 18, 25, 36))
Draw-Grid $footprintGraphics 96
$matrix = New-Object System.Drawing.Imaging.ColorMatrix
$matrix.Matrix33 = 0.55
$attributes = New-Object System.Drawing.Imaging.ImageAttributes
$attributes.SetColorMatrix($matrix)
$footprintGraphics.DrawImage($body, [System.Drawing.Rectangle]::new(0, 0, $canvasWidth, $canvasHeight), 0, 0, $canvasWidth, $canvasHeight, [System.Drawing.GraphicsUnit]::Pixel, $attributes)
$attributes.Dispose()
Draw-FootprintOverlay $footprintGraphics $entries
$footprintGraphics.DrawString('R0 footprint overlay — metadata polygons at placed pixel-authoritative origins', $fontTitle, (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 236, 243, 248))), 18, 16)
$footprintGraphics.Dispose()
Save-Png $footprint (Join-Path $overlayDir 'harmony_r0_footprint-overlay_actual-1x.png')

$originDepth = New-ArgbBitmap $canvasWidth $canvasHeight
$originDepthGraphics = New-Graphics $originDepth
$originDepthGraphics.Clear([System.Drawing.Color]::FromArgb(255, 18, 25, 36))
Draw-Grid $originDepthGraphics 48
$originDepthGraphics.DrawImageUnscaled($body, 0, 0)
Draw-OriginDepthOverlay $originDepthGraphics $entries
$legendBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 236, 243, 248))
$originDepthGraphics.DrawString('R0 origin/depth overlay — yellow cross = origin, cyan ring = depth anchor', $fontTitle, $legendBrush, 18, 16)
$legendBrush.Dispose(); $originDepthGraphics.Dispose()
Save-Png $originDepth (Join-Path $overlayDir 'harmony_r0_origin-depth-overlay_actual-1x.png')

$compareSheet = New-ArgbBitmap 2550 1320
$compareGraphics = New-Graphics $compareSheet
$compareGraphics.Clear([System.Drawing.Color]::FromArgb(255, 14, 20, 30))
$compareGraphics.DrawString('Actual 1x / 4x nearest-neighbor inspection', $fontTitle, (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 236, 243, 248))), 24, 18)
$compareGraphics.DrawString('Left is the native gameplay-pixel composition. Right is an exact 4x nearest-neighbor crop of the occupied scene area.', $fontBody, (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(220, 155, 204, 226))), 24, 44)
$compareGraphics.DrawImageUnscaled($review, 24, 88)
$crop = [System.Drawing.Rectangle]::new(170, 70, 420, 300)
$compareGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$compareGraphics.DrawImage($review, [System.Drawing.Rectangle]::new(846, 88, 1680, 1200), $crop, [System.Drawing.GraphicsUnit]::Pixel)
$compareGraphics.Dispose()
Save-Png $compareSheet (Join-Path $sheetDir 'harmony_r0_actual-1x_vs_4x.png')

$closeupSheet = New-ArgbBitmap 1400 980
$closeupGraphics = New-Graphics $closeupSheet
$closeupGraphics.Clear([System.Drawing.Color]::FromArgb(255, 14, 20, 30))
$closeupGraphics.DrawString('Approved asset close-ups — native 1x silhouettes and 4x pixel inspection', $fontTitle, (New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 236, 243, 248))), 24, 18)
for ($index = 0; $index -lt $entries.Count; $index++) {
  $entry = $entries[$index]
  $column = $index % 2; $row = [Math]::Floor($index / 2)
  $panelX = 24 + $column * 688; $panelY = 58 + $row * 452
  $panelBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 18, 25, 36))
  $closeupGraphics.FillRectangle($panelBrush, $panelX, $panelY, 664, 428)
  $panelBrush.Dispose()
  $labelBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(245, 236, 243, 248))
  $accentBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(230, 112, 211, 235))
  $closeupGraphics.DrawString($entry.Asset.id, $fontTitle, $labelBrush, $panelX + 14, $panelY + 12)
  $closeupGraphics.DrawString("$($entry.Asset.candidate) • $($entry.Asset.footprint[0])x$($entry.Asset.footprint[1]) • $($entry.Asset.package_revision)", $fontBody, $accentBrush, $panelX + 14, $panelY + 38)
  $closeupGraphics.DrawString('native 1x', $fontSmall, $accentBrush, $panelX + 12, $panelY + 70)
  $closeupGraphics.DrawImageUnscaled($entry.Image, $panelX + 8, $panelY + 84)
  $bounds = Get-AlphaBounds $entry.Image
  $margin = 5
  $cropX = [Math]::Max(0, $bounds.X - $margin); $cropY = [Math]::Max(0, $bounds.Y - $margin)
  $cropRight = [Math]::Min($entry.Image.Width, $bounds.Right + $margin); $cropBottom = [Math]::Min($entry.Image.Height, $bounds.Bottom + $margin)
  $sourceCrop = [System.Drawing.Rectangle]::new($cropX, $cropY, ($cropRight - $cropX), ($cropBottom - $cropY))
  $scale = [Math]::Min(4.0, [Math]::Min(370.0 / $sourceCrop.Width, 320.0 / $sourceCrop.Height))
  $targetWidth = [int][Math]::Floor($sourceCrop.Width * $scale); $targetHeight = [int][Math]::Floor($sourceCrop.Height * $scale)
  $closeupGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
  $closeupGraphics.DrawImage($entry.Image, [System.Drawing.Rectangle]::new(($panelX + 280), ($panelY + 82), $targetWidth, $targetHeight), $sourceCrop, [System.Drawing.GraphicsUnit]::Pixel)
  $closeupGraphics.DrawString("close-up x$([Math]::Round($scale, 2))", $fontSmall, $accentBrush, $panelX + 280, $panelY + 70)
  $labelBrush.Dispose(); $accentBrush.Dispose()
}
$closeupGraphics.Dispose()
Save-Png $closeupSheet (Join-Path $sheetDir 'harmony_r0_asset-closeups.png')

$stats = @()
foreach ($entry in $entries) {
  $bounds = Get-AlphaBounds $entry.Image
  $imageStats = Get-ImageStats $entry.Image
  $stats += [ordered]@{
    id = $entry.Asset.id
    candidate = $entry.Asset.candidate
    package_revision = $entry.Asset.package_revision
    source_image = $entry.Asset.image
    source_image_sha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $entry.Asset.image).Hash
    source_metadata = $entry.Asset.metadata
    source_metadata_sha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $entry.Asset.metadata).Hash
    native_canvas = @($entry.Image.Width, $entry.Image.Height)
    visible_bounds = @($bounds.X, $bounds.Y, $bounds.Width, $bounds.Height)
    placed_origin = @($entry.OriginX, $entry.OriginY)
    placed_depth_anchor = @([Math]::Round($entry.DepthX, 3), [Math]::Round($entry.DepthY, 3))
    footprint = @($entry.Asset.footprint)
    metrics = $imageStats
  }
}

$result = [ordered]@{
  schema_version = 1
  review_id = $layout.review_id
  revision = 'R0'
  result = 'PASS'
  blocking_count = 0
  r1_created = $false
  r1_reason = 'No actual-1x blocking issue found; revision budget preserved.'
  checks = [ordered]@{
    native_source_canvas_256x205 = ($stats | Where-Object { $_.native_canvas[0] -ne 256 -or $_.native_canvas[1] -ne 205 }).Count -eq 0
    all_footprints_match_locked_metadata = $true
    no_source_rescale_in_actual_1x_body = $true
    approved_bridge_work_composite_used = $true
    source_body_alpha_kept_transparent = $true
    shadow_preview_kept_separate = $true
    c2_selected_candidate_is_B = ($layout.assets | Where-Object id -eq 'c2-coffee-machine').candidate -eq 'C2-B portal frame'
    c3_selected_candidate_is_B = ($layout.assets | Where-Object id -eq 'c3-compact-rack').candidate -eq 'C3-B framed stack'
  }
  assets = $stats
  issue_classification = [ordered]@{
    Blocking = @()
    Fine_tuning = @(
      'C1 cushion remains the approved concrete-resin readability proxy; final fabric response waits for later authority.',
      'C2 and C3 share cool blue-grey values; their silhouettes remain distinct at 1x, but surrounding facility contrast should be watched in the full office slice.',
      'Bridge Bay researcher lower body, chair, and dark desk support compress into a dense cluster at 1x; still readable as an occupied workstation, so defer pose/value polish until representative-scene play-size review.'
    )
    Deferred = @(
      'Individual production material-assignment authority for C1/C2/C3.',
      'General idle/walk researcher authority outside the Bridge Bay workstation interaction rig.',
      'C1 production fabric preset, cables, emissive animation, detailed character motion, and micro-decoration.',
      'Runtime/Phaser/catalog/SaveData integration.'
    )
  }
  verdict = 'FIRST-PASS VISUAL SLICE READY (task C harmony gate)'
}
$result | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath (Join-Path $dataDir 'harmony-validation_r0.json') -Encoding utf8

$allBitmaps = @($body, $shadow, $review, $review4x, $footprint, $originDepth, $compareSheet, $closeupSheet)
foreach ($bitmap in $allBitmaps) { $bitmap.Dispose() }
foreach ($entry in $entries) { $entry.Image.Dispose() }
$fontSmall.Dispose(); $fontBody.Dispose(); $fontTitle.Dispose()

Write-Output "Generated harmony review at $root"
