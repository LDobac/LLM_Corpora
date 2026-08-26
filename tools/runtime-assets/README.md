# Runtime asset regeneration

Shipping atlases are derived from the immutable pre-optimization runtime source snapshot at
`cabc0d00eff37770cb5759d36795c33a53ffbdb2`. The predecessor PNGs and review payloads are
intentionally absent from `public/`; do not restore them to regenerate an atlas.

Extract the pinned snapshot to an empty temporary directory outside the repository:

```powershell
python tools/runtime-assets/extract_runtime_asset_sources.py --output-root C:\Temp\llm-runtime-sources
```

Then pass the appropriate immutable source directory explicitly:

```powershell
python tools/runtime-assets/build_item_runtime_atlases.py --source-root C:\Temp\llm-runtime-sources\public
python tools/runtime-assets/build_character_runtime_atlases.py --source-root C:\Temp\llm-runtime-sources\public\assets\runtime\character\appearance-pool
python tools/runtime-assets/build_facility_runtime_atlas_r11.py --source-root C:\Temp\llm-runtime-sources\public\assets\runtime\facility-tile-atlas\r10
python tools/runtime-assets/optimize_static_runtime_images.py --source-public-root C:\Temp\llm-runtime-sources\public
python tools/runtime-assets/build_tutorial_logo_runtime_atlas.py --source-root C:\Temp\llm-runtime-sources\public
python tools/runtime-assets/compact_ui_sfx_manifest.py --source-manifest C:\Temp\llm-runtime-sources\public\assets\runtime\audio\third-party\uisfx\v0.4.0\upstream-manifest.json
```

The BGM transcode intentionally takes the immutable upstream WAV as an explicit input instead of
reading the pruned runtime tree:

```powershell
pwsh -File tools/runtime-assets/optimize_bgm.ps1 -SourceWav C:\Temp\singularity_calm.wav
```

Each builder validates source hashes before writing deterministic runtime derivatives. Delete the
temporary snapshot after generation; it is not a repository input or a shipping artifact.
