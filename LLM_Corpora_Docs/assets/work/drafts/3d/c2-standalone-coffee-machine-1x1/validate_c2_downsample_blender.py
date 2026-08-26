"""Recompute C2 1x files with the canonical Blender helper and compare exact bytes."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path


HERE = Path(__file__).resolve().parent
LOOKDEV_DIR = HERE.parents[3] / "work" / "drafts" / "3d" / "common-lookdev-anchor"
for module_dir in (HERE, LOOKDEV_DIR):
    if str(module_dir) not in sys.path:
        sys.path.insert(0, str(module_dir))

from c2_coffee_machine_spec import CANDIDATES, ORIENTATIONS, OUTPUTS, VALIDATION_DIR  # noqa: E402
from common_lookdev_blender import downsample_rgba_box  # noqa: E402


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def main() -> None:
    recompute_dir = VALIDATION_DIR / "recomputed-downsample"
    recompute_dir.mkdir(parents=True, exist_ok=True)
    comparisons = {}
    for candidate in CANDIDATES:
        for orientation in ORIENTATIONS:
            for mode in ("greybox", "r2"):
                key = f"{mode}_{candidate}_{orientation}"
                recomputed = recompute_dir / f"coffee-machine_c2-r01_{candidate}_{orientation}_{mode}_1x.recomputed.png"
                downsample_rgba_box(OUTPUTS[f"{mode}_master_{candidate}_{orientation}"], recomputed, factor=4)
                expected = OUTPUTS[f"{mode}_1x_{candidate}_{orientation}"]
                comparisons[key] = {
                    "master": str(OUTPUTS[f"{mode}_master_{candidate}_{orientation}"]),
                    "expected": str(expected),
                    "recomputed": str(recomputed),
                    "expected_sha256": sha256(expected),
                    "recomputed_sha256": sha256(recomputed),
                    "byte_identical": expected.read_bytes() == recomputed.read_bytes(),
                }
    report = {
        "schema_version": 1,
        "tool": "common_lookdev_blender.downsample_rgba_box",
        "method": "premultiplied-alpha-4x4-box-through-canonical-Blender-image-loader",
        "comparisons": comparisons,
        "summary": {"passed": sum(record["byte_identical"] for record in comparisons.values()), "total": len(comparisons)},
    }
    report["summary"]["status"] = "pass" if report["summary"]["passed"] == report["summary"]["total"] else "fail"
    path = VALIDATION_DIR / "coffee-machine_c2-r01.downsample-blender-audit.json"
    path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps(report["summary"], indent=2))
    if report["summary"]["status"] != "pass":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
