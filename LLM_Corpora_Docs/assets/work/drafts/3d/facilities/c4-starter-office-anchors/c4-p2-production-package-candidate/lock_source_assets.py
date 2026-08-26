"""Lock existing C4-A/B/C approved source pixels into the C4-P2 candidate.

The 1x file is a byte-for-byte copy. The explicit 2x file is a deterministic
premultiplied-alpha box downsample from the existing 4x master. No render runs.
"""

from __future__ import annotations

import hashlib
import json
import shutil
import sys
from pathlib import Path


HERE = Path(__file__).resolve().parent
C4_ROOT = HERE.parent
C4A_DIR = C4_ROOT / "c4-a-floor"
if str(C4A_DIR) not in sys.path:
    sys.path.insert(0, str(C4A_DIR))

from build_c4a_floor_candidates import downsample_rgba  # noqa: E402


REVISION = "facility-package_c4p2-r01"
ASSET_DIR = HERE / "package-candidate" / "assets"
SOURCES = {
    "B": {
        "o000": (
            C4_ROOT / "c4-a-floor" / "facility-floor_c4a-r01_b_single_1x.png",
            C4_ROOT / "c4-a-floor" / "facility-floor_c4a-r01_b_single_master-4x.png",
        )
    },
    "W1": {
        orientation: (
            C4_ROOT / "c4-b-straight-wall" / f"facility-wall_c4b-r01_w1_{orientation}_single_1x.png",
            C4_ROOT / "c4-b-straight-wall" / f"facility-wall_c4b-r01_w1_{orientation}_single_master-4x.png",
        )
        for orientation in ("o000", "o090")
    },
    "K2": {
        orientation: (
            C4_ROOT / "c4-c-inner-corner" / f"facility-corner_c4c-r01_k2_{orientation}_single_1x.png",
            C4_ROOT / "c4-c-inner-corner" / f"facility-corner_c4c-r01_k2_{orientation}_single_master-4x.png",
        )
        for orientation in ("o000", "o090", "o180", "o270")
    },
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def main() -> None:
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    lock = {"revision": REVISION, "operation": "copy-1x-and-downsample-existing-4x-no-render", "modules": {}}
    for module_id, orientations in SOURCES.items():
        lock["modules"][module_id] = {}
        for orientation, (one_source, master_source) in orientations.items():
            prefix = f"{REVISION}_{module_id.lower()}_{orientation}"
            one_target = ASSET_DIR / f"{prefix}_1x.png"
            two_target = ASSET_DIR / f"{prefix}_2x.png"
            shutil.copyfile(one_source, one_target)
            downsample_rgba(master_source, two_target, 2)
            source_one_hash = sha256(one_source)
            copied_one_hash = sha256(one_target)
            if source_one_hash != copied_one_hash:
                raise RuntimeError(f"1x copy mismatch: {module_id} {orientation}")
            lock["modules"][module_id][orientation] = {
                "source_1x": str(one_source),
                "source_1x_sha256": source_one_hash,
                "candidate_1x": one_target.name,
                "candidate_1x_sha256": copied_one_hash,
                "byte_identical_1x": True,
                "source_master_4x": str(master_source),
                "source_master_4x_sha256": sha256(master_source),
                "candidate_2x": two_target.name,
                "candidate_2x_sha256": sha256(two_target),
                "two_x_method": "premultiplied-alpha-2x2-box-from-existing-4x",
            }
    (HERE / f"{REVISION}.source-pixel-lock.json").write_text(json.dumps(lock, indent=2), encoding="utf-8")
    print(json.dumps({"status": "locked", "modules": len(lock["modules"]), "orientations": 7}))


if __name__ == "__main__":
    main()
