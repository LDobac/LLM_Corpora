param(
    [string]$PilotDirectory = $PSScriptRoot,
    [string]$ReviewDirectory = (Join-Path $PSScriptRoot '..\..\..\review\3d\research-seat-pilot')
)

Add-Type -AssemblyName System.Drawing

$sourcePath = Join-Path $PilotDirectory 'research-seat-pilot_mannequin-desk-chair_0deg-greybox_r01t01.png'
$targetPath = Join-Path $PilotDirectory 'research-seat-pilot_mannequin-desk-chair_90deg-greybox_r01t01.png'
$outputPath = Join-Path $ReviewDirectory 'research-seat-pilot_mannequin_0deg-90deg_seated-contact-comparison_r01t01.png'

if (-not (Test-Path -LiteralPath $sourcePath)) { throw "Missing source render: $sourcePath" }
if (-not (Test-Path -LiteralPath $targetPath)) { throw "Missing target render: $targetPath" }
New-Item -ItemType Directory -Path $ReviewDirectory -Force | Out-Null

$canvas = New-Object System.Drawing.Bitmap 2048, 1050
$graphics = [System.Drawing.Graphics]::FromImage($canvas)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$graphics.Clear([System.Drawing.Color]::FromArgb(255, 16, 23, 31))

$source = [System.Drawing.Image]::FromFile($sourcePath)
$target = [System.Drawing.Image]::FromFile($targetPath)
$titleFont = New-Object System.Drawing.Font 'Segoe UI', 22, ([System.Drawing.FontStyle]::Bold)
$headerFont = New-Object System.Drawing.Font 'Segoe UI', 18, ([System.Drawing.FontStyle]::Bold)
$bodyFont = New-Object System.Drawing.Font 'Segoe UI', 15, ([System.Drawing.FontStyle]::Regular)
$smallFont = New-Object System.Drawing.Font 'Segoe UI', 13, ([System.Drawing.FontStyle]::Regular)
$whiteBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 235, 241, 247))
$mutedBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 167, 184, 198))
$passBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 116, 222, 176))
$cyanPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 61, 205, 238)), 2

try {
    $graphics.DrawString('GATE 4C | SIMPLE SEATED-CONTACT MANNEQUIN | r01t01', $titleFont, $whiteBrush, 30, 18)
    $graphics.DrawString('0 deg | source pose | 2x1', $headerFont, $whiteBrush, 30, 58)
    $graphics.DrawString('90 deg | same full assembly rigid transform | 1x2', $headerFont, $whiteBrush, 1050, 58)
    $graphics.DrawImage($source, 20, 94, 1000, 801)
    $graphics.DrawImage($target, 1028, 94, 1000, 801)
    $graphics.DrawLine($cyanPen, 1024, 54, 1024, 900)
    $graphics.DrawString('PASS 16/16 EACH', $headerFont, $passBrush, 30, 908)
    $graphics.DrawString('pelvis-seat 0.000 BU | feet-floor L/R 0.000/0.000 BU | back-backrest 0.000 BU | knee-table 0.125 BU | desk penetrations 0', $bodyFont, $whiteBrush, 270, 912)
    $graphics.DrawString('Rigid proof: desk 11/11 | chair 25/25 | mannequin 15/15 | same joints and local matrices | fixed camera | standing 80.000 px | seated 73.937 px', $bodyFont, $mutedBrush, 30, 950)
    $graphics.DrawString('Targeted correction: r01 upper-arm/tabletop penetration; r01t01 moved both shoulders and elbows -0.030 BU in local y. No direction-specific edit or repose.', $smallFont, $mutedBrush, 30, 990)
    $canvas.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
}
finally {
    $source.Dispose()
    $target.Dispose()
    $graphics.Dispose()
    $canvas.Dispose()
    $titleFont.Dispose()
    $headerFont.Dispose()
    $bodyFont.Dispose()
    $smallFont.Dispose()
    $whiteBrush.Dispose()
    $mutedBrush.Dispose()
    $passBrush.Dispose()
    $cyanPen.Dispose()
}

Write-Output "MANNEQUIN_4C_COMPARISON_SHEET=$outputPath"
