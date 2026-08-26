Add-Type -AssemblyName System.Drawing

$Root = 'C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\A-office-scene'

function Open-Bitmap([string]$Path) {
    $opened = [System.Drawing.Bitmap]::FromFile($Path)
    $copy = New-Object System.Drawing.Bitmap($opened.Width, $opened.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($copy)
    $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
    $graphics.DrawImageUnscaled($opened, 0, 0)
    $graphics.Dispose()
    $opened.Dispose()
    return $copy
}

function Save-Png($Bitmap, [string]$Path) {
    $Bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
}

function New-Nearest4x([string]$InputPath, [string]$OutputPath) {
    $source = Open-Bitmap $InputPath
    $target = New-Object System.Drawing.Bitmap($($source.Width * 4), $($source.Height * 4), [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($target)
    $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
    $graphics.DrawImage($source, (New-Object System.Drawing.Rectangle(0, 0, $target.Width, $target.Height)), 0, 0, $source.Width, $source.Height, [System.Drawing.GraphicsUnit]::Pixel)
    $graphics.Dispose()
    Save-Png $target $OutputPath
    $source.Dispose()
    $target.Dispose()
}

foreach ($revision in @('R0', 'R1')) {
    foreach ($variant in @('full-wall', 'cutaway')) {
        $input = Join-Path $Root "starter-office_${revision}_${variant}_actual-1x.png"
        $output = Join-Path $Root "starter-office_${revision}_${variant}_nearest-4x.png"
        New-Nearest4x $input $output
    }
}

$layout = Get-Content -Raw (Join-Path $Root 'starter-office_R1.layout.json') | ConvertFrom-Json
$base = Open-Bitmap (Join-Path $Root 'starter-office_R1_cutaway_actual-1x.png')
$font = New-Object System.Drawing.Font('Segoe UI', 8, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$smallFont = New-Object System.Drawing.Font('Segoe UI', 7, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
$colors = @(
    [System.Drawing.Color]::FromArgb(210, 34, 211, 238),
    [System.Drawing.Color]::FromArgb(210, 255, 178, 36),
    [System.Drawing.Color]::FromArgb(210, 93, 230, 118),
    [System.Drawing.Color]::FromArgb(210, 255, 103, 161)
)

$footprint = New-Object System.Drawing.Bitmap($base.Width, $base.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$fg = [System.Drawing.Graphics]::FromImage($footprint)
$fg.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
$fg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$fg.DrawImageUnscaled($base, 0, 0)
for ($i = 0; $i -lt $layout.placements.Count; $i++) {
    $placement = $layout.placements[$i]
    $points = @()
    foreach ($pair in $placement.footprint_polygon_px_1x) {
        $points += [System.Drawing.PointF]::new([single]$pair[0], [single]$pair[1])
    }
    $pen = New-Object System.Drawing.Pen($colors[$i], 2.0)
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(35, $colors[$i].R, $colors[$i].G, $colors[$i].B))
    $fg.FillPolygon($brush, $points)
    $fg.DrawPolygon($pen, [System.Drawing.PointF[]]$points)
    $labelBrush = New-Object System.Drawing.SolidBrush($colors[$i])
    $fg.DrawString($placement.kind, $font, $labelBrush, [single]$placement.origin_px_1x[0] + 4, [single]$placement.origin_px_1x[1] - 10)
    $pen.Dispose(); $brush.Dispose(); $labelBrush.Dispose()
}
$fg.Dispose()
Save-Png $footprint (Join-Path $Root 'starter-office_R1_footprint-overlay_actual-1x.png')
$footprint.Dispose()

$origin = New-Object System.Drawing.Bitmap($base.Width, $base.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$og = [System.Drawing.Graphics]::FromImage($origin)
$og.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
$og.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$og.DrawImageUnscaled($base, 0, 0)
$originPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(235, 44, 231, 255), 1.5)
$depthPen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(235, 255, 79, 178), 1.5)
$originBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(230, 44, 231, 255))
$depthBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(230, 255, 79, 178))
foreach ($placement in $layout.placements) {
    $ox = [single]$placement.origin_px_1x[0]; $oy = [single]$placement.origin_px_1x[1]
    $dx = [single]$placement.depth_anchor_px_1x[0]; $dy = [single]$placement.depth_anchor_px_1x[1]
    $og.DrawLine($depthPen, $ox, $oy, $dx, $dy)
    $og.FillEllipse($originBrush, $ox - 3, $oy - 3, 6, 6)
    $triangle = [System.Drawing.PointF[]]@(
        [System.Drawing.PointF]::new($dx, $dy - 4),
        [System.Drawing.PointF]::new($dx - 4, $dy + 3),
        [System.Drawing.PointF]::new($dx + 4, $dy + 3)
    )
    $og.FillPolygon($depthBrush, [System.Drawing.PointF[]]$triangle)
}
$og.DrawString('cyan circle = tile origin/pivot   magenta triangle = diagnostic depth anchor', $smallFont, [System.Drawing.Brushes]::White, 8, 8)
$og.Dispose(); $originPen.Dispose(); $depthPen.Dispose(); $originBrush.Dispose(); $depthBrush.Dispose()
Save-Png $origin (Join-Path $Root 'starter-office_R1_origin-depth-overlay_actual-1x.png')
$origin.Dispose()

function New-Comparison([string]$LeftPath, [string]$RightPath, [string]$LeftLabel, [string]$RightLabel, [string]$OutputPath) {
    $left = Open-Bitmap $LeftPath
    $right = Open-Bitmap $RightPath
    $sheet = New-Object System.Drawing.Bitmap(1024, 352, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($sheet)
    $graphics.Clear([System.Drawing.Color]::FromArgb(255, 16, 22, 33))
    $graphics.DrawImageUnscaled($left, 0, 32)
    $graphics.DrawImageUnscaled($right, 512, 32)
    $labelFont = New-Object System.Drawing.Font('Segoe UI', 14, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
    $graphics.DrawString($LeftLabel, $labelFont, [System.Drawing.Brushes]::White, 12, 8)
    $graphics.DrawString($RightLabel, $labelFont, [System.Drawing.Brushes]::White, 524, 8)
    $labelFont.Dispose(); $graphics.Dispose()
    Save-Png $sheet $OutputPath
    $left.Dispose(); $right.Dispose(); $sheet.Dispose()
}

New-Comparison (Join-Path $Root 'starter-office_R1_full-wall_actual-1x.png') (Join-Path $Root 'starter-office_R1_cutaway_actual-1x.png') 'R1 FULL WALL — ACTUAL 1x' 'R1 CUTAWAY — ACTUAL 1x' (Join-Path $Root 'starter-office_R1_full-vs-cutaway_actual-1x.png')
New-Comparison (Join-Path $Root 'starter-office_R0_cutaway_actual-1x.png') (Join-Path $Root 'starter-office_R1_cutaway_actual-1x.png') 'R0 CUTAWAY — BLOCKED VIEW' 'R1 CUTAWAY — CLEAR INTERIOR' (Join-Path $Root 'starter-office_R0-R1_cutaway-direct-compare_actual-1x.png')

$closeups = @(
    @{ Label = 'C1 SOFA A · 2x2'; Rect = [System.Drawing.Rectangle]::new(94, 105, 152, 150) },
    @{ Label = 'BRIDGE BAY + RESEARCHER · 2x2'; Rect = [System.Drawing.Rectangle]::new(262, 24, 150, 178) },
    @{ Label = 'C2-B COFFEE · 1x1'; Rect = [System.Drawing.Rectangle]::new(270, 155, 80, 158) },
    @{ Label = 'C3-B RACK · 1x1'; Rect = [System.Drawing.Rectangle]::new(398, 76, 100, 186) }
)
$sheet = New-Object System.Drawing.Bitmap(1024, 320, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$cg = [System.Drawing.Graphics]::FromImage($sheet)
$cg.Clear([System.Drawing.Color]::FromArgb(255, 16, 22, 33))
$cg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$cg.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$labelFont = New-Object System.Drawing.Font('Segoe UI', 12, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
for ($i = 0; $i -lt $closeups.Count; $i++) {
    $panelX = $i * 256
    $cg.DrawString($closeups[$i].Label, $labelFont, [System.Drawing.Brushes]::White, $panelX + 8, 8)
    $src = $closeups[$i].Rect
    $destRect = [System.Drawing.Rectangle]::new($panelX + 8, 32, 240, 280)
    $cg.DrawImage($base, $destRect, $src, [System.Drawing.GraphicsUnit]::Pixel)
}
$cg.Dispose(); $labelFont.Dispose()
Save-Png $sheet (Join-Path $Root 'starter-office_R1_asset-closeups_nearest.png')
$sheet.Dispose()

$shadow = New-Object System.Drawing.Bitmap($base.Width, $base.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$sg = [System.Drawing.Graphics]::FromImage($shadow)
$sg.Clear([System.Drawing.Color]::Transparent)
$sg.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$shadowBrush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(45, 11, 23, 34))
foreach ($placement in $layout.placements) {
    $xs = @($placement.footprint_polygon_px_1x | ForEach-Object { [single]$_[0] })
    $ys = @($placement.footprint_polygon_px_1x | ForEach-Object { [single]$_[1] })
    $minX = ($xs | Measure-Object -Minimum).Minimum; $maxX = ($xs | Measure-Object -Maximum).Maximum
    $minY = ($ys | Measure-Object -Minimum).Minimum; $maxY = ($ys | Measure-Object -Maximum).Maximum
    $width = [single](($maxX - $minX) * 0.70)
    $height = [single]([Math]::Max(6.0, ($maxY - $minY) * 0.32))
    $cx = [single](($minX + $maxX) / 2.0); $cy = [single]($maxY - 5.0)
    $sg.FillEllipse($shadowBrush, $cx - $width / 2.0, $cy - $height / 2.0, $width, $height)
}
$sg.Dispose(); $shadowBrush.Dispose()
Save-Png $shadow (Join-Path $Root 'starter-office_R1_S2-contact-shadow_separate_actual-1x.png')
$shadow.Dispose()
New-Nearest4x (Join-Path $Root 'starter-office_R1_S2-contact-shadow_separate_actual-1x.png') (Join-Path $Root 'starter-office_R1_S2-contact-shadow_separate_nearest-4x.png')

$base.Dispose(); $font.Dispose(); $smallFont.Dispose()
