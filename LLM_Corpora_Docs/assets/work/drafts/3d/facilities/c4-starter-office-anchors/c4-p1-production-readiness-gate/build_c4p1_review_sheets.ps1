param()

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$Here = Split-Path -Parent $MyInvocation.MyCommand.Path
$AssetsRoot = (Resolve-Path (Join-Path $Here '..\..\..\..\..\..')).Path
$ReviewRoot = Join-Path $AssetsRoot 'work\review\3d\facilities\c4-starter-office-anchors\c4-p1-production-readiness-gate'
$Stem = 'facility-readiness_c4p1-r01'
$Sheet = Join-Path $ReviewRoot ($Stem + '_single-visual-gate.png')
$Actual = Join-Path $ReviewRoot ($Stem + '_actual-1x-comparison.png')
New-Item -ItemType Directory -Force -Path $ReviewRoot | Out-Null

$Bg = [System.Drawing.Color]::FromArgb(255, 15, 25, 35)
$White = [System.Drawing.Color]::FromArgb(255, 234, 241, 247)
$Cyan = [System.Drawing.Color]::FromArgb(255, 110, 223, 246)
$Yellow = [System.Drawing.Color]::FromArgb(255, 255, 199, 90)
$Green = [System.Drawing.Color]::FromArgb(255, 111, 227, 155)
$Border = [System.Drawing.Color]::FromArgb(255, 58, 78, 93)
$CheckerA = [System.Drawing.Color]::FromArgb(255, 207, 214, 220)
$CheckerB = [System.Drawing.Color]::FromArgb(255, 119, 131, 142)

function New-Font([float]$Size, [bool]$Bold = $false) {
    $style = if ($Bold) { [System.Drawing.FontStyle]::Bold } else { [System.Drawing.FontStyle]::Regular }
    return [System.Drawing.Font]::new('Segoe UI', $Size, $style, [System.Drawing.GraphicsUnit]::Pixel)
}

function Draw-Text($Graphics, [string]$Text, [float]$X, [float]$Y, [System.Drawing.Color]$Color, [float]$Size, [bool]$Bold = $false) {
    $font = New-Font $Size $Bold
    $brush = [System.Drawing.SolidBrush]::new($Color)
    try { $Graphics.DrawString($Text, $font, $brush, $X, $Y) } finally { $brush.Dispose(); $font.Dispose() }
}

function Draw-Panel($Graphics, [string]$Path, [int]$X, [int]$Y, [int]$Scale) {
    $image = [System.Drawing.Image]::FromFile($Path)
    try {
        $width = $image.Width * $Scale
        $height = $image.Height * $Scale
        $borderBrush = [System.Drawing.SolidBrush]::new($Border)
        try { $Graphics.FillRectangle($borderBrush, $X - 3, $Y - 3, $width + 6, $height + 6) } finally { $borderBrush.Dispose() }
        $a = [System.Drawing.SolidBrush]::new($CheckerA)
        $b = [System.Drawing.SolidBrush]::new($CheckerB)
        try {
            $tile = 32 * $Scale
            for ($yy = 0; $yy -lt $height; $yy += $tile) {
                for ($xx = 0; $xx -lt $width; $xx += $tile) {
                    $brush = if ((($xx / $tile) + ($yy / $tile)) % 2 -eq 0) { $a } else { $b }
                    $Graphics.FillRectangle($brush, $X + $xx, $Y + $yy, [Math]::Min($tile, $width - $xx), [Math]::Min($tile, $height - $yy))
                }
            }
        } finally { $a.Dispose(); $b.Dispose() }
        $oldInterpolation = $Graphics.InterpolationMode
        $Graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
        $Graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::Half
        $Graphics.DrawImage($image, [System.Drawing.Rectangle]::new($X, $Y, $width, $height), 0, 0, $image.Width, $image.Height, [System.Drawing.GraphicsUnit]::Pixel)
        $Graphics.InterpolationMode = $oldInterpolation
    } finally { $image.Dispose() }
}

function Image-Path([string]$Suffix) { return Join-Path $Here ($Stem + '_' + $Suffix + '_1x.png') }

$canvas = [System.Drawing.Bitmap]::new(2800, 2150, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($canvas)
try {
    $graphics.Clear($Bg)
    $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    Draw-Text $graphics 'C4-P1 / SINGLE PRODUCTION-READINESS VISUAL GATE' 80 42 $White 48 $true
    Draw-Text $graphics 'IMMUTABLE INPUTS: C4-A B / C4-B W1 1.62x0.18 BU / C4-C K2 / C4-S1 L1 / 64x32 2:1' 80 108 $Cyan 23 $true
    Draw-Text $graphics 'TOP: F0 full-height control vs F1 segmented low-front cutaway (recommended)' 80 160 $Yellow 26 $true

    $orientations = @('o000','o090','o180','o270')
    for ($i = 0; $i -lt $orientations.Count; $i++) {
        $x = 80 + (670 * $i)
        $label = $orientations[$i].ToUpperInvariant()
        Draw-Text $graphics $label ($x + 212) 210 $White 26 $true
        Draw-Text $graphics 'F0 CONTROL' ($x + 190) 252 $Cyan 20 $true
        Draw-Panel $graphics (Image-Path ('cutaway_' + $orientations[$i] + '_f0')) $x 290 2
        Draw-Text $graphics 'F1 RECOMMENDED' ($x + 168) 690 $Green 20 $true
        Draw-Panel $graphics (Image-Path ('cutaway_' + $orientations[$i] + '_f1')) $x 728 2
    }

    Draw-Text $graphics 'FUNCTIONAL + CONNECTION MINIMUM / SAME GEOMETRY' 80 1140 $White 30 $true
    Draw-Text $graphics 'D1 door / N1 window / E1 external corner / CAP1 wall end-cap' 80 1185 $Cyan 22 $true
    Draw-Text $graphics 'ALL DIMENSIONS BELOW ARE VISUAL-GATE CANDIDATES, NOT APPROVED PRODUCTION VALUES' 80 1223 $Yellow 21 $true
    Draw-Text $graphics 'NEUTRAL GREYBOX' 300 1268 $White 23 $true
    Draw-Panel $graphics (Image-Path 'modules_greybox') 80 1310 3
    Draw-Text $graphics 'COMMON R2 SCOPED LOOK CANDIDATE' 1110 1268 $White 23 $true
    Draw-Panel $graphics (Image-Path 'modules_r2') 990 1310 3

    Draw-Text $graphics 'CANDIDATE NUMBERS: D1 clear 0.72 x 1.42 BU; N1 clear width 0.62 BU, sill/head 0.62/1.42 BU.' 1800 1330 $White 22 $false
    Draw-Text $graphics 'F1 front visible height: 0.46 BU; far segments remain W1 full height 1.62 BU.' 1800 1380 $White 22 $false
    Draw-Text $graphics 'Mixed O090/O270 order: far segment -> interior -> front segment; K2 post follows front.' 1800 1430 $Green 22 $true
    Draw-Text $graphics 'T/CROSS: not created; current evidence does not establish need.' 1800 1500 $Cyan 22 $true
    Draw-Text $graphics 'SEPARATE ENGINE SHADOW: retained; no body/floor shadow baked.' 1800 1548 $Cyan 22 $true
    Draw-Text $graphics 'NOT APPROVED: any candidate, dimensions, materials, runtime/catalog, full office.' 1800 1618 $Yellow 21 $true
    Draw-Text $graphics 'RECOMMENDATION: F1 + D1 + N1 + E1 + CAP1 as the minimum next scoped set.' 1800 1700 $Green 23 $true
    Draw-Text $graphics 'USER GATE: approve this recommendation, or name one targeted change.' 1800 1760 $Yellow 24 $true

    $canvas.Save($Sheet, [System.Drawing.Imaging.ImageFormat]::Png)
} finally { $graphics.Dispose(); $canvas.Dispose() }

$actualCanvas = [System.Drawing.Bitmap]::new(1420, 1320, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$actualGraphics = [System.Drawing.Graphics]::FromImage($actualCanvas)
try {
    $actualGraphics.Clear($Bg)
    $actualGraphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
    Draw-Text $actualGraphics 'C4-P1 ACTUAL 1X / PIXEL-AUTHORITATIVE COMPARISON' 52 32 $White 32 $true
    Draw-Text $actualGraphics 'Each panel below is native 256x192. No enlarged interpolation.' 52 80 $Cyan 19 $true
    $orientations = @('o000','o090','o180','o270')
    for ($i = 0; $i -lt $orientations.Count; $i++) {
        $y = 135 + ($i * 230)
        Draw-Text $actualGraphics ($orientations[$i].ToUpperInvariant() + '  F0') 52 ($y - 28) $White 18 $true
        Draw-Panel $actualGraphics (Image-Path ('cutaway_' + $orientations[$i] + '_f0')) 52 $y 1
        Draw-Text $actualGraphics ($orientations[$i].ToUpperInvariant() + '  F1') 360 ($y - 28) $Green 18 $true
        Draw-Panel $actualGraphics (Image-Path ('cutaway_' + $orientations[$i] + '_f1')) 360 $y 1
    }
    Draw-Text $actualGraphics 'MODULES / GREYBOX' 720 107 $White 18 $true
    Draw-Panel $actualGraphics (Image-Path 'modules_greybox') 720 135 1
    Draw-Text $actualGraphics 'MODULES / R2 SCOPED LOOK' 1030 107 $White 18 $true
    Draw-Panel $actualGraphics (Image-Path 'modules_r2') 1030 135 1
    Draw-Text $actualGraphics 'F0 O180: floor hidden. F1: interior restored.' 720 382 $Yellow 20 $true
    Draw-Text $actualGraphics 'D1/N1/E1/CAP1: candidates only; no production decision.' 720 432 $Cyan 19 $true
    Draw-Text $actualGraphics 'Technical pass != visual approval.' 720 492 $Green 22 $true
    $actualCanvas.Save($Actual, [System.Drawing.Imaging.ImageFormat]::Png)
} finally { $actualGraphics.Dispose(); $actualCanvas.Dispose() }

Write-Output (@{ status = 'built'; review_sheet = $Sheet; actual_1x_sheet = $Actual } | ConvertTo-Json -Compress)
