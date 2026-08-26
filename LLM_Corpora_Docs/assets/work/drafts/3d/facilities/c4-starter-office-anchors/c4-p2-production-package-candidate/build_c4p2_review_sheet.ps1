$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
$Assets = Join-Path $Here 'package-candidate\assets'
$Review = 'C:\Workspace\LLM_Corpora_Docs\assets\work\review\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate'
New-Item -ItemType Directory -Force -Path $Review | Out-Null
$Output = Join-Path $Review 'facility-package_c4p2-r01_single-decision-gate.png'

$canvas = [System.Drawing.Bitmap]::new(1600, 1260, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($canvas)
$graphics.Clear([System.Drawing.Color]::FromArgb(255, 18, 25, 32))
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
$graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
$titleFont = [System.Drawing.Font]::new('Segoe UI', 26, [System.Drawing.FontStyle]::Bold)
$headingFont = [System.Drawing.Font]::new('Segoe UI', 14, [System.Drawing.FontStyle]::Bold)
$bodyFont = [System.Drawing.Font]::new('Segoe UI', 11)
$smallFont = [System.Drawing.Font]::new('Segoe UI', 9)
$white = [System.Drawing.Brushes]::White
$muted = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 170, 186, 198))
$yellow = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255, 245, 197, 66))
$line = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(255, 65, 82, 94), 1)

try {
    $graphics.DrawString('C4-P2 FACILITY PACKAGE — SCOPED DECISIONS APPROVED', $titleFont, $white, 40, 26)
    $graphics.DrawString('Exact 1x package pixels. Five contract policies approved 2026-08-15; production/runtime/catalog remain blocked.', $bodyFont, $muted, 42, 72)
    $graphics.DrawString('Source locks', $headingFont, $white, 42, 112)
    $sourceItems = @(
        @{ Module='B'; Orientation='o000'; X=42 },
        @{ Module='W1'; Orientation='o000'; X=280 },
        @{ Module='W1'; Orientation='o090'; X=520 },
        @{ Module='K2'; Orientation='o000'; X=760 },
        @{ Module='K2'; Orientation='o090'; X=970 },
        @{ Module='K2'; Orientation='o180'; X=1180 },
        @{ Module='K2'; Orientation='o270'; X=1390 }
    )
    foreach ($item in $sourceItems) {
        $name = "facility-package_c4p2-r01_$($item.Module.ToLower())_$($item.Orientation)_1x.png"
        $path = Join-Path $Assets $name
        $img = [System.Drawing.Image]::FromFile($path)
        try {
            $maxW = if ($item.Module -eq 'B') { 180 } else { 170 }
            $maxH = 150
            $scale = [Math]::Min($maxW / $img.Width, $maxH / $img.Height)
            $w = [int]($img.Width * $scale); $h = [int]($img.Height * $scale)
            $graphics.DrawImage($img, $item.X, 150, $w, $h)
            $graphics.DrawString("$($item.Module) $($item.Orientation.ToUpper())", $smallFont, $muted, $item.X, 306)
        } finally { $img.Dispose() }
    }
    $graphics.DrawString('B: one canonical raster + 3 aliases   W1: O000/O090 canonical + opposite aliases   K2: four unique rasters', $bodyFont, $yellow, 42, 336)
    $graphics.DrawLine($line, 40, 370, 1560, 370)

    $orientations = @('o000','o090','o180','o270')
    for ($i=0; $i -lt 4; $i++) {
        $graphics.DrawString($orientations[$i].ToUpper(), $headingFont, $white, 260 + 330*$i, 388)
    }
    $rows = @(
        @{ Id='D1'; Note='rigid four, no mirror; swing/handed variants unapproved' },
        @{ Id='N1'; Note='rigid four, no mirror; full-height' },
        @{ Id='E1'; Note='rigid four, no mirror; full-height' },
        @{ Id='CAP1'; Note='rigid four, no mirror; full-height' }
    )
    for ($rowIndex=0; $rowIndex -lt $rows.Count; $rowIndex++) {
        $row = $rows[$rowIndex]
        $y = 430 + 150*$rowIndex
        $graphics.DrawString($row.Id, $headingFont, $white, 42, $y + 32)
        $graphics.DrawString($row.Note, $smallFont, $yellow, 42, $y + 62)
        for ($i=0; $i -lt 4; $i++) {
            $path = Join-Path $Assets "facility-package_c4p2-r01_$($row.Id.ToLower())_$($orientations[$i])_1x.png"
            $img = [System.Drawing.Image]::FromFile($path)
            try {
                $scale = [Math]::Min(270 / $img.Width, 125 / $img.Height)
                $w=[int]($img.Width*$scale); $h=[int]($img.Height*$scale)
                $x=230+330*$i+(270-$w)/2
                $graphics.DrawImage($img, [int]$x, $y, $w, $h)
            } finally { $img.Dispose() }
        }
    }
    $graphics.DrawLine($line, 40, 1032, 1560, 1032)
    $graphics.DrawString('F1 segmented cutaway evidence', $headingFont, $white, 42, 1048)
    $graphics.DrawString('Approved contract: far wall -> interior -> front low wall. 0.46 BU is structural-only; renderer and part exports remain blocked.', $smallFont, $yellow, 42, 1078)
    for ($i=0; $i -lt 4; $i++) {
        $path = Join-Path $Assets "facility-package_c4p2-r01_f1_$($orientations[$i])_1x.png"
        $img = [System.Drawing.Image]::FromFile($path)
        try {
            $scale = [Math]::Min(280 / $img.Width, 135 / $img.Height)
            $w=[int]($img.Width*$scale); $h=[int]($img.Height*$scale)
            $x=230+330*$i+(280-$w)/2
            $graphics.DrawImage($img, [int]$x, 1098, $w, $h)
        } finally { $img.Dispose() }
    }
    $canvas.Save($Output, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output $Output
} finally {
    $graphics.Dispose(); $canvas.Dispose(); $titleFont.Dispose(); $headingFont.Dispose(); $bodyFont.Dispose(); $smallFont.Dispose(); $muted.Dispose(); $yellow.Dispose(); $line.Dispose()
}
