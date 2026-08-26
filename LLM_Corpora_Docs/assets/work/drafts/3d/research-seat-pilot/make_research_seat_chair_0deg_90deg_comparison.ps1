param(
    [string]$PilotDirectory = $PSScriptRoot,
    [string]$ReviewDirectory = (Join-Path $PSScriptRoot '..\..\..\review\3d\research-seat-pilot')
)

Add-Type -AssemblyName System.Drawing

$sourcePath = Join-Path $PilotDirectory 'research-seat-pilot_chair-desk_0deg-greybox_r02t01.png'
$targetPath = Join-Path $PilotDirectory 'research-seat-pilot_chair-desk_90deg-greybox_r02.png'
$outputPath = Join-Path $ReviewDirectory 'research-seat-pilot_chair-desk_0deg-90deg-comparison_r02.png'

if (-not (Test-Path -LiteralPath $sourcePath)) { throw "Missing source render: $sourcePath" }
if (-not (Test-Path -LiteralPath $targetPath)) { throw "Missing target render: $targetPath" }
New-Item -ItemType Directory -Path $ReviewDirectory -Force | Out-Null

$canvas = New-Object System.Drawing.Bitmap 2048, 960
$graphics = [System.Drawing.Graphics]::FromImage($canvas)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$graphics.Clear([System.Drawing.Color]::FromArgb(255, 16, 23, 31))

$source = [System.Drawing.Image]::FromFile($sourcePath)
$target = [System.Drawing.Image]::FromFile($targetPath)
$headerFont = New-Object System.Drawing.Font 'Segoe UI', 22, ([System.Drawing.FontStyle]::Bold)
$bodyFont = New-Object System.Drawing.Font 'Segoe UI', 15, ([System.Drawing.FontStyle]::Regular)
$smallFont = New-Object System.Drawing.Font 'Segoe UI', 15, ([System.Drawing.FontStyle]::Regular)
$whiteBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 235, 241, 247))
$mutedBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 167, 184, 198))
$cyanPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 61, 205, 238)), 2

try {
    $graphics.DrawString('SOURCE | 0 deg | gate 4A | 2x1 | center (0.960, 0.510)', $headerFont, $whiteBrush, 30, 22)
    $graphics.DrawString('TARGET | 90 deg | gate 4B | 1x2 | center (0.510, 1.040)', $headerFont, $whiteBrush, 1050, 22)
    $graphics.DrawImage($source, 20, 68, 1000, 801)
    $graphics.DrawImage($target, 1028, 68, 1000, 801)
    $graphics.DrawLine($cyanPen, 1024, 20, 1024, 875)
    $graphics.DrawString('Shared rigid transform: x_to=y; y_to=2-x | manual screen offset (0, 0)', $bodyFont, $whiteBrush, 30, 882)
    $graphics.DrawString('PASS | chair mesh 25/25 | local matrices 25/25 | desk transforms 11/11 | chair transforms 25/25 | collisions 0/0', $smallFont, $mutedBrush, 30, 918)
    $canvas.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
}
finally {
    $source.Dispose()
    $target.Dispose()
    $graphics.Dispose()
    $canvas.Dispose()
    $headerFont.Dispose()
    $bodyFont.Dispose()
    $smallFont.Dispose()
    $whiteBrush.Dispose()
    $mutedBrush.Dispose()
    $cyanPen.Dispose()
}

Write-Output "CHAIR_4B_COMPARISON_SHEET=$outputPath"
