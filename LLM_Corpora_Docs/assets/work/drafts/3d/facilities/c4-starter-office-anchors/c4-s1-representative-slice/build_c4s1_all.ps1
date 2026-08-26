param(
    [string]$BlenderExecutable = 'C:\Program Files\Blender Foundation\Blender 5.1\blender.exe',
    [string]$PythonExecutable = 'C:\Users\yikol\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe'
)

$builder = Join-Path $PSScriptRoot 'build_c4s1_slice.py'
$reviewBuilder = Join-Path $PSScriptRoot 'build_c4s1_review_sheet.py'

& $BlenderExecutable --background --python $builder
if ($LASTEXITCODE -ne 0) {
    throw "C4-S1 Blender build failed with exit code $LASTEXITCODE"
}

& $PythonExecutable $reviewBuilder
if ($LASTEXITCODE -ne 0) {
    throw "C4-S1 deterministic review-sheet build failed with exit code $LASTEXITCODE"
}
