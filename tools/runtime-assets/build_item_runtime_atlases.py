"""Build the shared trimmed runtime item atlas r01.

This is a derived presentation overlay.  It validates and reads the immutable
Bridge Bay, standalone, personal-PC r02, and visual-production r01 source
manifests without rewriting their acceptance authority.  Each active source
PNG becomes a Phaser JSON Hash frame whose name is the original source texture
key.  Alpha trimming retains the original logical canvas through sourceSize and
spriteSourceSize.

Regeneration order: extract the predecessor ``public`` tree from git history
or the repository Docs archive, pass that directory through ``--source-root``,
run this script, then prune the predecessor PNG payloads.  A source-frame
contract fixture is emitted under src/ so normal regression tests do not
import the predecessor public tree after pruning.
"""

from __future__ import annotations

import argparse
import hashlib
import json
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from typing import Any, Iterable

from PIL import Image


REPO_ROOT = Path(__file__).resolve().parents[2]
PUBLIC_ROOT = REPO_ROOT / "public"
DEFAULT_SOURCE_ROOT = PUBLIC_ROOT
OUTPUT_ROOT = PUBLIC_ROOT / "assets" / "runtime" / "item-atlas" / "r01"
OUTPUT_MANIFEST = OUTPUT_ROOT / "runtime-item-atlas-r01.manifest.json"
FIXTURE_PATH = (
    REPO_ROOT / "src" / "game" / "assets" / "fixtures"
    / "runtime-item-atlas-source-frame-contract.json"
)
PUBLIC_BASE = "/assets/runtime/item-atlas/r01"
PACKAGE_REVISION = "runtime-item-atlas-r01"
LOGICAL_PADDING_1X = 2
MAX_PAGE_EDGE = 2048
RESOLUTIONS = {"1x": 1, "2x": 2}
EXPECTED_FAMILY_COUNTS = {
    "bridge-bay": 4,
    "standalone": 11,
    "personal-pc-desk": 2,
    "visual-production": 79,
}


@dataclass(frozen=True)
class ManifestSource:
    source_id: str
    family: str
    package_revision: str
    path: Path
    sha256: str
    authority_sha256: str | None = None


@dataclass(frozen=True)
class SourceFrame:
    family: str
    source_id: str
    source_package_revision: str
    source_manifest_sha256: str
    source_texture_key: str
    source_sha256: str
    resolution: str
    pixel_scale: int
    source_size: tuple[int, int]
    trim_box: tuple[int, int, int, int]
    source_rgba: bytes
    trimmed_rgba: bytes
    trimmed_image: Image.Image

    @property
    def frame_name(self) -> str:
        return self.source_texture_key

    @property
    def dedupe_key(self) -> tuple[int, int, int, int, bytes]:
        left, top, right, bottom = self.trim_box
        return left, top, right - left, bottom - top, self.trimmed_rgba


@dataclass(frozen=True)
class Placement:
    page_index: int
    x: int
    y: int
    width: int
    height: int


@dataclass
class PageCursor:
    x: int = 0
    y: int = 0
    row_height: int = 0
    used_width: int = 0
    used_height: int = 0


SOURCE_MANIFESTS = (
    ManifestSource(
        "bridge-bay/research-seat", "bridge-bay", "bridge-bay-r02p01",
        PUBLIC_ROOT / "assets/runtime/furniture/research-seat/bridge-bay-r02p01/furniture_research-seat_bridge-bay-r02p01.manifest.json",
        "3A13700C0EC3BED183D4B02E9E76DF0FCE5CCCD24FDC1F3913BE963BD5EBCAC7",
    ),
    ManifestSource(
        "bridge-bay/research-seat-chair-in", "bridge-bay", "bridge-bay-r02p01",
        PUBLIC_ROOT / "assets/runtime/furniture/research-seat-chair-in/bridge-bay-r02p01/furniture_research-seat-chair-in_bridge-bay-r02p01.manifest.json",
        "0F85B117059FEEF85F883BE9D3B6CB1344838E716197FEEA5DF8C1E3C9020000",
    ),
    ManifestSource(
        "standalone/sofa", "standalone", "c1-r02p02",
        PUBLIC_ROOT / "assets/runtime/furniture/sofa/c1-r02p02/manifest.json",
        "B6B20CBA592DF951C44AC2ED1295FDB24CB5889A3C87C8A7A7505A965F4BFFF3",
    ),
    ManifestSource(
        "standalone/coffee-machine", "standalone", "c2-b-r01p02",
        PUBLIC_ROOT / "assets/runtime/furniture/coffee-machine/c2-b-r01p02/manifest.json",
        "FE090BDD3222B0D27B465B1EC118A5C4CB3E1FA5BA877DEE334BDD32348CB2EF",
    ),
    ManifestSource(
        "standalone/compact-rack", "standalone", "c3-b-r02p01",
        PUBLIC_ROOT / "assets/runtime/equipment/compact-rack/c3-b-r02p01/manifest.json",
        "4E6F4F3768031B961F6BDDC389EC41DB1EF0D2A7B186607B15FE4B057FBA35AC",
    ),
    ManifestSource(
        "standalone/data-center-hvac", "standalone", "facility-fixture-r01",
        PUBLIC_ROOT / "assets/runtime/furniture/data-center-hvac/facility-fixture-r01/manifest.json",
        "6700F46745DF1738F9E74BD333CCA23A13406543CC242DC0ADC75CD9584A9059",
    ),
    ManifestSource(
        "standalone/data-center-vent", "standalone", "facility-fixture-r01",
        PUBLIC_ROOT / "assets/runtime/furniture/data-center-vent/facility-fixture-r01/manifest.json",
        "9607D384E4B6D0F90883466FA000831FE68CB3E02F8165F176676B1E67038EFE",
    ),
    ManifestSource(
        "standalone/ocean-support-column", "standalone", "facility-fixture-r01",
        PUBLIC_ROOT / "assets/runtime/furniture/ocean-support-column/facility-fixture-r01/manifest.json",
        "8A1B70E9255ECA549C67A9C92282825159A363A2B41837782C2DEE8DA84C497E",
    ),
    ManifestSource(
        "personal-pc-desk/r02", "personal-pc-desk", "personal-pc-desk-r02",
        PUBLIC_ROOT / "assets/runtime/equipment/personal-pc-desk/r02/personal-pc-desk-r02.manifest.json",
        "DFE325F60E3C69A713F8039E7A9791AE17493BAA552AD97B328DBDE20F7FDAD7",
    ),
    ManifestSource(
        "visual-production/r01", "visual-production", "visual-production-r01",
        PUBLIC_ROOT / "assets/runtime/visual-production/r01/visual-production-r01.manifest.json",
        "4618C7B2AE2A081D051CDF855CEE15B9EB5A0D67FFD5B1141700F9518A7A259E",
        "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928",
    ),
)

def build(source_root: Path = DEFAULT_SOURCE_ROOT) -> None:
    OUTPUT_ROOT.mkdir(parents=True, exist_ok=True)
    FIXTURE_PATH.parent.mkdir(parents=True, exist_ok=True)
    documents = validate_and_read_source_manifests(source_root)
    frames = collect_source_frames(documents, source_root)
    artifacts: list[dict[str, Any]] = []
    fixture_resolutions: dict[str, Any] = {}
    for resolution, pixel_scale in RESOLUTIONS.items():
        selected = sorted(
            (frame for frame in frames if frame.resolution == resolution),
            key=lambda frame: frame.source_texture_key,
        )
        artifacts.append(build_resolution(selected, resolution, pixel_scale))
        fixture_resolutions[resolution] = fixture_rows(selected)

    source_authorities = [
        {
            "sourceId": source.source_id,
            "family": source.family,
            "packageRevision": source.package_revision,
            "manifestSha256": source.sha256,
            **({"authoritySha256": source.authority_sha256} if source.authority_sha256 else {}),
        }
        for source in SOURCE_MANIFESTS
    ]
    semantic_catalog, semantic_evidence = build_semantic_catalog(documents, source_root)
    validate_shipping_semantics(semantic_catalog)
    manifest = {
        "schemaVersion": "1.0.0",
        "recordType": "runtime-item-atlas-package",
        "packageRevision": PACKAGE_REVISION,
        "status": "runtime-derived-source-authority-overlay",
        "sourceAuthorities": source_authorities,
        "semanticCatalog": semantic_catalog,
        "optimization": {
            "logicalFrameCountPerResolution": 96,
            "logicalPadding1x": LOGICAL_PADDING_1X,
            "maximumPageEdgePixels": MAX_PAGE_EDGE,
            "dedupeIdentity": "exact-trimmed-rgba-and-trim-offset",
        },
        "resolutions": artifacts,
    }
    write_compact_json(OUTPUT_MANIFEST, manifest)
    write_json(FIXTURE_PATH, {
        "schemaVersion": "1.0.0",
        "recordType": "runtime-item-atlas-source-frame-contract",
        "derivedPackageRevision": PACKAGE_REVISION,
        "sourceAuthorities": source_authorities,
        "semanticEvidence": semantic_evidence,
        "familyFrameCountsPerResolution": EXPECTED_FAMILY_COUNTS,
        "resolutions": fixture_resolutions,
    })
    print(
        f"Built {PACKAGE_REVISION}: 96 logical frames per resolution, "
        + ", ".join(
            f"{row['resolution']}={len(row['pages'])} page(s)/{row['uniqueTrimmedRectCount']} rects"
            for row in artifacts
        ),
    )


def build_semantic_catalog(
    documents: dict[str, dict[str, Any]],
    source_root: Path,
) -> tuple[dict[str, Any], list[dict[str, str]]]:
    evidence: list[dict[str, str]] = []

    def load(snapshot_id: str, relative_path: str) -> dict[str, Any]:
        path = source_root / relative_path
        document = read_json(path)
        evidence.append({"id": snapshot_id, "sha256": sha256_path(path)})
        return document

    bridge_components: dict[str, Any] = {}
    for component, source_id, base, stem in (
        (
            "static", "bridge-bay/research-seat",
            "assets/runtime/furniture/research-seat/bridge-bay-r02p01",
            "furniture_research-seat",
        ),
        (
            "chair-in", "bridge-bay/research-seat-chair-in",
            "assets/runtime/furniture/research-seat-chair-in/bridge-bay-r02p01",
            "furniture_research-seat-chair-in",
        ),
    ):
        source = next(item for item in SOURCE_MANIFESTS if item.source_id == source_id)
        source_manifest = documents[source_id]
        bridge_components[component] = {
            "stableAssetId": source_manifest["stable_asset_id"],
            "packageRevision": source_manifest["package_revision"],
            "candidateKey": source_manifest["candidate_key"],
            "representations": stripped_legacy_orientation_representations(source_manifest),
            "metadataByOrientation": {
                orientation: load(
                    f"bridge-bay:{component}:metadata:{orientation}",
                    f"{base}/{stem}_{orientation}_bridge-bay-r02p01.metadata.json",
                )
                for orientation in ("o000", "o090")
            },
            "sourceManifestSha256": source.sha256,
        }

    standalone_packages: list[dict[str, Any]] = []
    standalone_sources = [source for source in SOURCE_MANIFESTS if source.family == "standalone"]
    standalone_config = {
        "standalone/sofa": ("sofa", "furniture-orientations", "assets/runtime/furniture/sofa/c1-r02p02", "furniture_sofa", [2, 2]),
        "standalone/coffee-machine": ("coffee-machine", "furniture-orientations", "assets/runtime/furniture/coffee-machine/c2-b-r01p02", "furniture_coffee-machine", [1, 1]),
        "standalone/compact-rack": ("compact-rack", "furniture-orientations", "assets/runtime/equipment/compact-rack/c3-b-r02p01", "equipment_compact-rack", [1, 1]),
        "standalone/data-center-hvac": ("data-center-hvac", "fixed-o000", "assets/runtime/furniture/data-center-hvac/facility-fixture-r01", "furniture_data-center-hvac", [2, 1]),
        "standalone/data-center-vent": ("data-center-vent", "fixed-o000", "assets/runtime/furniture/data-center-vent/facility-fixture-r01", "furniture_data-center-vent", [1, 1]),
        "standalone/ocean-support-column": ("ocean-support-column", "fixed-o000", "assets/runtime/furniture/ocean-support-column/facility-fixture-r01", "furniture_ocean-support-column", [1, 1]),
    }
    for source in standalone_sources:
        visual_key, rotation_policy, base, stem, footprint = standalone_config[source.source_id]
        document = documents[source.source_id]
        standalone_packages.append({
            "visualKey": visual_key,
            "stableAssetId": document["stable_asset_id"],
            "payloadRevision": document["package_revision"],
            "candidateKey": document["candidate_key"],
            "rotationPolicy": rotation_policy,
            "logicalFootprint": footprint,
            "representations": stripped_legacy_orientation_representations(
                document,
                ("o000",) if rotation_policy == "fixed-o000" else ("o000", "o090"),
            ),
            "layerCompositionOrder": document.get("layer_composition_order"),
            "metadataByOrientation": {
                orientation: load(
                    f"standalone:{visual_key}:metadata:{orientation}",
                    f"{base}/{stem}_{orientation}_{document['package_revision']}.metadata.json",
                )
                for orientation in ("o000", "o090")
            },
            "sourceManifestSha256": source.sha256,
            "authoritySemantics": "compatibility-allowlist-not-individual-asset-assignment",
        })

    personal_pc = documents["personal-pc-desk/r02"]
    personal_pc_semantic = {
        key: value for key, value in personal_pc.items()
        if key != "layers"
    }
    personal_pc_semantic["layers"] = [
        {
            "layer": layer["layer"],
            "representations": [strip_camel_representation(value) for value in layer["representations"]],
        }
        for layer in personal_pc["layers"]
    ]

    visual = documents["visual-production/r01"]
    active_placeables = {"basic-rack", "expansion-rack", "high-density-rack"}
    visual_semantic = {
        "schemaVersion": visual["schemaVersion"],
        "packageRevision": visual["packageRevision"],
        "status": visual["status"],
        "authoritySha256": visual["authoritySha256"],
        "projection": visual["projection"],
        "placeables": [
            {
                **{key: value for key, value in placeable.items() if key != "orientations"},
                "orientations": [
                    {
                        **{
                            key: value for key, value in orientation.items()
                            if key not in ("representations", "foregroundRepresentations")
                        },
                        "representations": [strip_camel_representation(value) for value in orientation["representations"]],
                        "foregroundRepresentations": [
                            strip_camel_representation(value)
                            for value in orientation["foregroundRepresentations"]
                        ],
                    }
                    for orientation in placeable["orientations"]
                ],
            }
            for placeable in visual["placeables"]
            if placeable["visualKey"] in active_placeables
        ],
        "serverAssets": [
            {
                **{
                    key: value for key, value in server.items()
                    if key not in ("representations", "rackFaceplateProfiles")
                },
                "representations": [strip_camel_representation(value) for value in server["representations"]],
                "rackFaceplateProfiles": [
                    {
                        **{key: value for key, value in profile.items() if key != "representations"},
                        "representations": [strip_camel_representation(value) for value in profile["representations"]],
                    }
                    for profile in server["rackFaceplateProfiles"]
                ],
            }
            for server in visual["serverAssets"]
        ],
    }

    r03_path = "assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.manifest.json"
    r03_document = load("personal-pc-desk:r03:semantic-manifest", r03_path)
    r03_semantic = strip_r03_render_payload(r03_document)
    validation_path = source_root / "assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.technical-validation.json"
    evidence.append({
        "id": "personal-pc-desk:r03:technical-validation",
        "sha256": sha256_path(validation_path),
    })

    catalog = {
        "bridgeBay": {
            "packageRevision": "bridge-bay-r02p01",
            "canonicalAuthoritySha256": "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928",
            "components": bridge_components,
        },
        "standalone": {"packages": standalone_packages},
        "personalPcDeskR02": personal_pc_semantic,
        "visualProduction": visual_semantic,
        "personalPcDeskR03": r03_semantic,
    }
    return (sanitize_shipping_semantics(catalog), evidence)


def sanitize_shipping_semantics(value: Any) -> Any:
    if isinstance(value, dict):
        source_key = value.get("texture_key") or value.get("sourceTextureKey")
        return {
            key: (
                f"source-authority:{source_key}"
                if isinstance(child, str) and child.startswith("/assets/runtime/") and isinstance(source_key, str)
                else f"source-authority:{sha256_bytes(child.encode('utf-8'))[:16]}"
                if isinstance(child, str) and child.startswith("/assets/runtime/")
                else sanitize_shipping_semantics(child)
            )
            for key, child in value.items()
        }
    if isinstance(value, list):
        return [sanitize_shipping_semantics(child) for child in value]
    if isinstance(value, str):
        return normalize_authoring_path(value)
    return value


def normalize_authoring_path(value: str) -> str:
    normalized = value.replace('\\', '/')
    docs_prefixes = (
        'C:/Workspace/LLM_Corpora/LLM_Corpora_Docs/',
        'C:/Workspace/LLM_Corpora_Docs/',
    )
    for prefix in docs_prefixes:
        if normalized.lower().startswith(prefix.lower()):
            relative = normalized[len(prefix):]
            repository_path = REPO_ROOT / 'LLM_Corpora_Docs' / Path(relative)
            if not repository_path.is_file():
                raise RuntimeError(f'Normalized authoring source does not exist: {repository_path}')
            return f'LLM_Corpora_Docs/{relative}'
    if len(normalized) >= 3 and normalized[1:3] == ':/':
        raise RuntimeError(f'Absolute authoring path cannot enter the shipping manifest: {value}')
    return value


def validate_shipping_semantics(value: dict[str, Any]) -> None:
    encoded = json.dumps(value, ensure_ascii=False, separators=(',', ':'))
    forbidden = ('C:\\', 'C:/Workspace', '/assets/runtime/furniture/',
                 '/assets/runtime/equipment/', '/assets/runtime/visual-production/')
    for marker in forbidden:
        if marker in encoded:
            raise RuntimeError(f'Forbidden shipping semantic path remains: {marker}')


def stripped_legacy_orientation_representations(
    document: dict[str, Any],
    selected_orientations: tuple[str, ...] = ("o000", "o090"),
) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    for orientation in document["orientations"]:
        if orientation["orientation"] not in selected_orientations:
            continue
        for value in orientation["representations"]:
            result.append(strip_legacy_representation(value))
        for value in orientation.get("foreground_representations", []):
            result.append(strip_legacy_representation(value))
    return result


def strip_legacy_representation(value: dict[str, Any]) -> dict[str, Any]:
    return {
        "resolution": value["resolution"],
        "pixelScale": value["pixel_scale"],
        "sourceTextureKey": value["texture_key"],
        "sourceSha256": value["sha256"],
        "sourceSize": value["dimensions"],
        **({"layer": value["layer"]} if "layer" in value else {}),
    }


def strip_camel_representation(value: dict[str, Any]) -> dict[str, Any]:
    return {
        "resolution": value["resolution"],
        "pixelScale": value["pixelScale"],
        "sourceTextureKey": value["textureKey"],
        "sourceSha256": value["sha256"],
        "sourceSize": value["dimensions"],
    }


def strip_r03_render_payload(document: dict[str, Any]) -> dict[str, Any]:
    result = {
        key: value for key, value in document.items()
        if key not in ("layers", "actorWorkClip", "technicalAcceptance", "source", "review")
    }
    clip = document["actorWorkClip"]
    result["actorWorkClip"] = {
        key: value for key, value in clip.items() if key != "frames"
    }
    result["actorWorkClip"]["frames"] = [
        {key: value for key, value in frame.items() if key != "representations"}
        for frame in clip["frames"]
    ]
    result["technicalAcceptance"] = {
        key: value for key, value in document["technicalAcceptance"].items()
        if key != "validationPublicUrl"
    }
    return result


def source_manifest_path(source_root: Path, source: ManifestSource) -> Path:
    return source_root / source.path.relative_to(PUBLIC_ROOT)


def validate_and_read_source_manifests(source_root: Path) -> dict[str, dict[str, Any]]:
    documents: dict[str, dict[str, Any]] = {}
    for source in SOURCE_MANIFESTS:
        path = source_manifest_path(source_root, source)
        actual = sha256_path(path)
        if actual != source.sha256:
            raise RuntimeError(
                f"Source manifest drift for {source.source_id}: {actual} != {source.sha256}",
            )
        document = read_json(path)
        if source.authority_sha256 is not None:
            require_equal(document.get("authoritySha256"), source.authority_sha256, source.source_id)
        documents[source.source_id] = document
    return documents


def collect_source_frames(
    documents: dict[str, dict[str, Any]],
    source_root: Path,
) -> list[SourceFrame]:
    frames: list[SourceFrame] = []
    for source in SOURCE_MANIFESTS:
        document = documents[source.source_id]
        if source.family == "bridge-bay":
            frames.extend(legacy_orientation_frames(source, document, ("o000", "o090"), source_root))
        elif source.family == "standalone":
            orientations = ("o000",) if source.source_id in {
                "standalone/data-center-hvac",
                "standalone/data-center-vent",
                "standalone/ocean-support-column",
            } else ("o000", "o090")
            frames.extend(legacy_orientation_frames(source, document, orientations, source_root))
        elif source.family == "personal-pc-desk":
            for layer in require_list(document, "layers"):
                frames.extend(representation_frames(
                    source, require_list(layer, "representations"), source_root, camel=True,
                ))
        else:
            frames.extend(visual_production_frames(source, document, source_root))

    for resolution in RESOLUTIONS:
        selected = [frame for frame in frames if frame.resolution == resolution]
        if len(selected) != 96:
            raise RuntimeError(f"Expected 96 {resolution} logical frames, found {len(selected)}")
        if len({frame.source_texture_key for frame in selected}) != 96:
            raise RuntimeError(f"Duplicate {resolution} source texture keys entered the item atlas")
        family_counts = {
            family: sum(frame.family == family for frame in selected)
            for family in EXPECTED_FAMILY_COUNTS
        }
        if family_counts != EXPECTED_FAMILY_COUNTS:
            raise RuntimeError(f"Unexpected {resolution} family frame inventory: {family_counts}")
    return frames


def legacy_orientation_frames(
    source: ManifestSource,
    document: dict[str, Any],
    selected_orientations: tuple[str, ...],
    source_root: Path,
) -> list[SourceFrame]:
    result: list[SourceFrame] = []
    for orientation in require_list(document, "orientations"):
        if require_string(orientation, "orientation") not in selected_orientations:
            continue
        result.extend(representation_frames(
            source, require_list(orientation, "representations"), source_root,
        ))
        if "foreground_representations" in orientation:
            result.extend(representation_frames(
                source, require_list(orientation, "foreground_representations"), source_root,
            ))
    return result


def visual_production_frames(
    source: ManifestSource,
    document: dict[str, Any],
    source_root: Path,
) -> list[SourceFrame]:
    result: list[SourceFrame] = []
    active_placeables = {"basic-rack", "expansion-rack", "high-density-rack"}
    for placeable in require_list(document, "placeables"):
        if require_string(placeable, "visualKey") not in active_placeables:
            continue
        for orientation in require_list(placeable, "orientations"):
            result.extend(representation_frames(
                source, require_list(orientation, "representations"), source_root, camel=True,
            ))
            result.extend(representation_frames(
                source, require_list(orientation, "foregroundRepresentations"), source_root, camel=True,
            ))
    for server in require_list(document, "serverAssets"):
        result.extend(representation_frames(
            source, require_list(server, "representations"), source_root, camel=True,
        ))
        for profile in require_list(server, "rackFaceplateProfiles"):
            result.extend(representation_frames(
                source, require_list(profile, "representations"), source_root, camel=True,
            ))
    return result


def representation_frames(
    source: ManifestSource,
    representations: list[Any],
    source_root: Path,
    *,
    camel: bool = False,
) -> list[SourceFrame]:
    result: list[SourceFrame] = []
    keys = {
        "resolution": "resolution",
        "pixel_scale": "pixelScale" if camel else "pixel_scale",
        "texture_key": "textureKey" if camel else "texture_key",
        "public_url": "publicUrl" if camel else "public_url",
        "sha256": "sha256",
        "dimensions": "dimensions",
    }
    for value in representations:
        record = require_dict(value, f"{source.source_id} representation")
        resolution = require_string(record, keys["resolution"])
        if resolution not in RESOLUTIONS:
            raise RuntimeError(f"Unsupported resolution {resolution} in {source.source_id}")
        pixel_scale = require_int(record, keys["pixel_scale"])
        if pixel_scale != RESOLUTIONS[resolution]:
            raise RuntimeError(f"Pixel scale drift in {source.source_id} {resolution}")
        texture_key = require_string(record, keys["texture_key"])
        public_url = require_string(record, keys["public_url"])
        expected_sha = require_sha256(record, keys["sha256"])
        dimensions_value = require_list(record, keys["dimensions"])
        dimensions = (int(dimensions_value[0]), int(dimensions_value[1]))
        image_path = source_root / public_url.lstrip("/")
        if sha256_path(image_path) != expected_sha:
            raise RuntimeError(f"Source PNG drift for {texture_key}")
        image = Image.open(image_path).convert("RGBA")
        if image.size != dimensions:
            raise RuntimeError(f"Source dimensions drift for {texture_key}: {image.size} != {dimensions}")
        trim_box = image.getchannel("A").getbbox()
        if trim_box is None:
            raise RuntimeError(f"Fully transparent active source frame: {texture_key}")
        trimmed = image.crop(trim_box)
        result.append(SourceFrame(
            family=source.family,
            source_id=source.source_id,
            source_package_revision=source.package_revision,
            source_manifest_sha256=source.sha256,
            source_texture_key=texture_key,
            source_sha256=expected_sha,
            resolution=resolution,
            pixel_scale=pixel_scale,
            source_size=dimensions,
            trim_box=trim_box,
            source_rgba=image.tobytes(),
            trimmed_rgba=trimmed.tobytes(),
            trimmed_image=trimmed,
        ))
    return result


def build_resolution(
    frames: list[SourceFrame],
    resolution: str,
    pixel_scale: int,
) -> dict[str, Any]:
    padding = LOGICAL_PADDING_1X * pixel_scale
    unique_by_key: dict[tuple[int, int, int, int, bytes], SourceFrame] = {}
    for frame in frames:
        unique_by_key.setdefault(frame.dedupe_key, frame)
    unique = sorted(
        unique_by_key.values(),
        key=lambda frame: (
            -frame.trimmed_image.height,
            -frame.trimmed_image.width,
            sha256_bytes(frame.trimmed_rgba),
            frame.trim_box[:2],
            frame.source_texture_key,
        ),
    )
    placements, cursors = pack_pages(unique, padding)
    page_frames: list[dict[str, dict[str, Any]]] = [dict() for _ in cursors]
    page_images = [
        Image.new("RGBA", page_dimensions(cursor), (0, 0, 0, 0))
        for cursor in cursors
    ]
    for frame in unique:
        placement = placements[frame.dedupe_key]
        paste_with_extrusion(
            page_images[placement.page_index],
            frame.trimmed_image,
            placement.x,
            placement.y,
            padding,
        )
    frame_rows: list[dict[str, Any]] = []
    for frame in frames:
        placement = placements[frame.dedupe_key]
        left, top, right, bottom = frame.trim_box
        frame_document = {
            "frame": {
                "x": placement.x,
                "y": placement.y,
                "w": placement.width,
                "h": placement.height,
            },
            "rotated": False,
            "trimmed": frame.trim_box != (0, 0, frame.source_size[0], frame.source_size[1]),
            "spriteSourceSize": {
                "x": left,
                "y": top,
                "w": right - left,
                "h": bottom - top,
            },
            "sourceSize": {"w": frame.source_size[0], "h": frame.source_size[1]},
        }
        page_frames[placement.page_index][frame.frame_name] = frame_document
        frame_rows.append({
            "family": frame.family,
            "sourceId": frame.source_id,
            "sourcePackageRevision": frame.source_package_revision,
            "sourceManifestSha256": frame.source_manifest_sha256,
            "sourceTextureKey": frame.source_texture_key,
            "sourceSha256": frame.source_sha256,
            "sourceRgbaSha256": sha256_bytes(frame.source_rgba),
            "trimmedRgbaSha256": sha256_bytes(frame.trimmed_rgba),
            "frameName": frame.frame_name,
            "pageIndex": placement.page_index,
            "sourceSize": list(frame.source_size),
            "trimmed": frame_document["trimmed"],
            "spriteSourceSize": {
                "x": left, "y": top,
                "width": right - left, "height": bottom - top,
            },
            "frame": {
                "x": placement.x, "y": placement.y,
                "width": placement.width, "height": placement.height,
            },
        })

    page_rows: list[dict[str, Any]] = []
    for page_index, (image, frames_document) in enumerate(zip(page_images, page_frames, strict=True)):
        texture_key = atlas_texture_key(resolution, page_index)
        image_path = OUTPUT_ROOT / f"runtime-item-atlas-r01_{resolution}_p{page_index:02d}.webp"
        atlas_path = OUTPUT_ROOT / f"runtime-item-atlas-r01_{resolution}_p{page_index:02d}.atlas.json"
        png_bytes = encode_png(image)
        image_bytes = encode_lossless_webp(image)
        if len(image_bytes) >= len(png_bytes):
            raise RuntimeError(
                f"Lossless WebP is not smaller than PNG for {resolution} page {page_index}",
            )
        decoded = Image.open(BytesIO(image_bytes)).convert("RGBA")
        if decoded.size != image.size or decoded.tobytes() != image.tobytes():
            raise RuntimeError(f"Lossless WebP RGBA round-trip drifted for {resolution} page {page_index}")
        obsolete_png = image_path.with_suffix(".png")
        obsolete_png.unlink(missing_ok=True)
        image_path.write_bytes(image_bytes)
        ordered_frames = {key: frames_document[key] for key in sorted(frames_document)}
        atlas_document = {
            "frames": ordered_frames,
            "meta": {
                "app": "tools/runtime-assets/build_item_runtime_atlases.py",
                "version": "1.0.0",
                "image": image_path.name,
                "format": "RGBA8888",
                "size": {"w": image.width, "h": image.height},
                "scale": "1",
            },
        }
        atlas_bytes = compact_json_bytes(atlas_document)
        atlas_path.write_bytes(atlas_bytes)
        page_rows.append({
            "pageIndex": page_index,
            "textureKey": texture_key,
            "imageUrl": f"{PUBLIC_BASE}/{image_path.name}",
            "imageSha256": sha256_bytes(image_bytes),
            "atlasUrl": f"{PUBLIC_BASE}/{atlas_path.name}",
            "atlasSha256": sha256_bytes(atlas_bytes),
            "dimensions": [image.width, image.height],
            "paddingPixels": padding,
            "frameNames": sorted(frames_document),
        })

    for row in frame_rows:
        row["textureKey"] = page_rows[row["pageIndex"]]["textureKey"]
    verify_resolution(frames, page_images, page_frames, placements, padding)
    return {
        "resolution": resolution,
        "pixelScale": pixel_scale,
        "logicalFrameCount": len(frames),
        "uniqueTrimmedRectCount": len(unique),
        "pages": page_rows,
        "frames": sorted(frame_rows, key=lambda row: row["sourceTextureKey"]),
    }


def pack_pages(
    unique: list[SourceFrame],
    padding: int,
) -> tuple[dict[tuple[int, int, int, int, bytes], Placement], list[PageCursor]]:
    placements: dict[tuple[int, int, int, int, bytes], Placement] = {}
    cursors = [PageCursor()]
    for frame in unique:
        outer_width = frame.trimmed_image.width + padding * 2
        outer_height = frame.trimmed_image.height + padding * 2
        if outer_width > MAX_PAGE_EDGE or outer_height > MAX_PAGE_EDGE:
            raise RuntimeError(f"Trimmed source is too large for an atlas page: {frame.source_texture_key}")
        cursor = cursors[-1]
        if cursor.x + outer_width > MAX_PAGE_EDGE:
            cursor.x = 0
            cursor.y += cursor.row_height
            cursor.row_height = 0
        if cursor.y + outer_height > MAX_PAGE_EDGE:
            cursor = PageCursor()
            cursors.append(cursor)
        page_index = len(cursors) - 1
        placements[frame.dedupe_key] = Placement(
            page_index,
            cursor.x + padding,
            cursor.y + padding,
            frame.trimmed_image.width,
            frame.trimmed_image.height,
        )
        cursor.used_width = max(cursor.used_width, cursor.x + outer_width)
        cursor.used_height = max(cursor.used_height, cursor.y + outer_height)
        cursor.x += outer_width
        cursor.row_height = max(cursor.row_height, outer_height)
    return placements, cursors


def page_dimensions(cursor: PageCursor) -> tuple[int, int]:
    if cursor.used_width <= 0 or cursor.used_height <= 0:
        raise RuntimeError('Atlas page cannot be empty')
    return cursor.used_width, cursor.used_height


def paste_with_extrusion(
    atlas: Image.Image,
    image: Image.Image,
    x: int,
    y: int,
    padding: int,
) -> None:
    width, height = image.size
    atlas.paste(image, (x, y))
    atlas.paste(image.crop((0, 0, width, 1)).resize((width, padding), Image.Resampling.NEAREST), (x, y - padding))
    atlas.paste(image.crop((0, height - 1, width, height)).resize((width, padding), Image.Resampling.NEAREST), (x, y + height))
    atlas.paste(image.crop((0, 0, 1, height)).resize((padding, height), Image.Resampling.NEAREST), (x - padding, y))
    atlas.paste(image.crop((width - 1, 0, width, height)).resize((padding, height), Image.Resampling.NEAREST), (x + width, y))
    atlas.paste(image.getpixel((0, 0)), (x - padding, y - padding, x, y))
    atlas.paste(image.getpixel((width - 1, 0)), (x + width, y - padding, x + width + padding, y))
    atlas.paste(image.getpixel((0, height - 1)), (x - padding, y + height, x, y + height + padding))
    atlas.paste(image.getpixel((width - 1, height - 1)), (x + width, y + height, x + width + padding, y + height + padding))


def verify_resolution(
    frames: list[SourceFrame],
    page_images: list[Image.Image],
    page_frames: list[dict[str, dict[str, Any]]],
    placements: dict[tuple[int, int, int, int, bytes], Placement],
    padding: int,
) -> None:
    all_names = set().union(*(set(page) for page in page_frames))
    if all_names != {frame.frame_name for frame in frames}:
        raise RuntimeError("Atlas page frame coverage drifted")
    for frame in frames:
        placement = placements[frame.dedupe_key]
        atlas = page_images[placement.page_index]
        restored = Image.new("RGBA", frame.source_size, (0, 0, 0, 0))
        cropped = atlas.crop((
            placement.x,
            placement.y,
            placement.x + placement.width,
            placement.y + placement.height,
        ))
        restored.paste(cropped, frame.trim_box[:2])
        if restored.tobytes() != frame.source_rgba:
            raise RuntimeError(f"Exact source-canvas reconstruction failed: {frame.source_texture_key}")
        if padding > 0:
            top = atlas.crop((placement.x, placement.y - padding, placement.x + placement.width, placement.y))
            expected_top = cropped.crop((0, 0, placement.width, 1)).resize(top.size, Image.Resampling.NEAREST)
            if top.tobytes() != expected_top.tobytes():
                raise RuntimeError(f"Top edge extrusion drifted: {frame.source_texture_key}")


def fixture_rows(frames: list[SourceFrame]) -> list[dict[str, Any]]:
    return [{
        "family": frame.family,
        "sourceId": frame.source_id,
        "sourcePackageRevision": frame.source_package_revision,
        "sourceManifestSha256": frame.source_manifest_sha256,
        "sourceTextureKey": frame.source_texture_key,
        "sourcePngSha256": frame.source_sha256,
        "sourceSize": list(frame.source_size),
        "alphaBounds": list(frame.trim_box),
        "sourceRgbaSha256": sha256_bytes(frame.source_rgba),
        "trimmedRgbaSha256": sha256_bytes(frame.trimmed_rgba),
    } for frame in frames]


def atlas_texture_key(resolution: str, page_index: int) -> str:
    return f"llm.runtime::item-atlas::{PACKAGE_REVISION}::{resolution}::page-{page_index:02d}"


def encode_png(image: Image.Image) -> bytes:
    output = BytesIO()
    image.save(output, format="PNG", optimize=False, compress_level=9)
    return output.getvalue()


def encode_lossless_webp(image: Image.Image) -> bytes:
    output = BytesIO()
    image.save(output, format="WEBP", lossless=True, quality=100, method=6, exact=True)
    return output.getvalue()


def json_bytes(value: Any) -> bytes:
    return (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def compact_json_bytes(value: Any) -> bytes:
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")


def write_json(path: Path, value: Any) -> None:
    path.write_bytes(json_bytes(value))


def write_compact_json(path: Path, value: Any) -> None:
    path.write_bytes(compact_json_bytes(value))


def read_json(path: Path) -> dict[str, Any]:
    return require_dict(json.loads(path.read_text(encoding="utf-8")), str(path))


def sha256_path(path: Path) -> str:
    if not path.is_file():
        raise RuntimeError(f"Missing source file: {path}")
    return sha256_bytes(path.read_bytes())


def sha256_bytes(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest().upper()


def require_dict(value: Any, label: str) -> dict[str, Any]:
    if not isinstance(value, dict):
        raise RuntimeError(f"{label} must be an object")
    return value


def require_list(value: dict[str, Any], key: str) -> list[Any]:
    result = value.get(key)
    if not isinstance(result, list):
        raise RuntimeError(f"{key} must be an array")
    return result


def require_string(value: dict[str, Any], key: str) -> str:
    result = value.get(key)
    if not isinstance(result, str) or not result:
        raise RuntimeError(f"{key} must be a non-empty string")
    return result


def require_int(value: dict[str, Any], key: str) -> int:
    result = value.get(key)
    if not isinstance(result, int) or isinstance(result, bool):
        raise RuntimeError(f"{key} must be an integer")
    return result


def require_sha256(value: dict[str, Any], key: str) -> str:
    result = require_string(value, key)
    if len(result) != 64 or any(character not in "0123456789ABCDEF" for character in result):
        raise RuntimeError(f"{key} must be an uppercase SHA-256")
    return result


def require_equal(actual: Any, expected: Any, label: str) -> None:
    if actual != expected:
        raise RuntimeError(f"{label} drifted: {actual!r} != {expected!r}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        '--source-root',
        type=Path,
        required=True,
        help='Directory containing the immutable predecessor public assets tree.',
    )
    return parser.parse_args()


if __name__ == "__main__":
    arguments = parse_args()
    build(arguments.source_root.resolve())
