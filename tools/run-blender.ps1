[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string] $ScriptPath,

    [string] $BlenderExecutable = "$env:ProgramFiles\Blender Foundation\Blender 5.1\blender.exe",

    [string[]] $AdditionalArguments = @()
)

$ErrorActionPreference = 'Stop'

$resolvedScript = (Resolve-Path -LiteralPath $ScriptPath).Path
$resolvedBlender = (Resolve-Path -LiteralPath $BlenderExecutable).Path
$cacheRoot = Join-Path ([System.IO.Path]::GetTempPath()) 'Codex\BlenderCache'
New-Item -ItemType Directory -Force -Path $cacheRoot | Out-Null

$previousHome = $env:HOME
$previousXdgCacheHome = $env:XDG_CACHE_HOME

try {
    # Blender's legacy thumbnail code can fall back to a malformed relative home
    # directory when HOME is absent in non-interactive Windows processes.
    $env:HOME = $cacheRoot
    $env:XDG_CACHE_HOME = $cacheRoot

    & $resolvedBlender --background --python $resolvedScript -- @AdditionalArguments
    if ($LASTEXITCODE -ne 0) {
        throw "Blender exited with code $LASTEXITCODE."
    }
}
finally {
    $env:HOME = $previousHome
    $env:XDG_CACHE_HOME = $previousXdgCacheHome
}
