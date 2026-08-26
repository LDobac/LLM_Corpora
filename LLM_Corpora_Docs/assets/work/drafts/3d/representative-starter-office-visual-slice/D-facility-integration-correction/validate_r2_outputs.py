from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageChops


ROOT = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\representative-starter-office-visual-slice\D-facility-integration-correction")
A_ROOT = ROOT.parent / "A-office-scene"
AUTHORITY = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\approved\3d\common-lookdev-anchor\common-lookdev-anchor_r02c01.production-material-authority.yaml")
MASTER = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\preproduction-calibration\production-gate-master-handoff_2026-08-16.md")
PROJECTION = Path(r"C:\Workspace\LLM_Corpora_Docs\assets\work\drafts\3d\facilities\c4-starter-office-anchors\c4-p2-production-package-candidate\facility-package_c4p2-r01_projection.blend")


def sha256(path):
    digest = hashlib.sha256()
    with Path(path).open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest().upper()


def check(record, check_id, passed, detail):
    record["checks"].append({"id": check_id, "pass": bool(passed), "detail": detail})


def main():
    record = {"schema_version": 1, "revision": "R2", "checks": [], "files": {}}
    expected = {
        "starter-office_R2.blend": None,
        "starter-office_R2_full-wall_actual-1x.png": (512, 320),
        "starter-office_R2_cutaway_actual-1x.png": (512, 320),
        "starter-office_R2_full-wall_master-4x.png": (2048, 1280),
        "starter-office_R2_cutaway_master-4x.png": (2048, 1280),
        "starter-office_R2_full-wall_nearest-4x.png": (2048, 1280),
        "starter-office_R2_cutaway_nearest-4x.png": (2048, 1280),
        "starter-office_R2_full-vs-cutaway_actual-1x.png": (1024, 354),
        "starter-office_R1-R2_cutaway-direct-comparison_actual-1x.png": (1024, 354),
        "starter-office_R2_four-facility-closeups.png": (960, 840),
        "starter-office_R2_footprint-overlay_actual-1x.png": (512, 320),
        "starter-office_R2_origin-depth-overlay_actual-1x.png": (512, 320),
        "starter-office_R2_facility-connection-overlay_actual-1x.png": (512, 320),
        "starter-office_R1_four-module-diagnostic-overlay_actual-1x.png": (512, 320),
        "starter-office_R2_S2-contact-shadow_separate_actual-1x.png": (512, 320),
        "starter-office_R2_S2-contact-shadow_separate_nearest-4x.png": (2048, 1280),
        "starter-office_R2.facility-layout.json": None,
        "starter-office_R2.validation.json": None,
        "facility-source-measurements.json": None,
        "starter-office_R1_facility-diagnosis.json": None,
    }
    for name, size in expected.items():
        path = ROOT / name
        exists = path.exists()
        check(record, f"exists::{name}", exists, str(path))
        if not exists:
            continue
        item = {"sha256": sha256(path), "bytes": path.stat().st_size}
        if size:
            with Image.open(path) as image:
                item["size"] = list(image.size)
                item["mode"] = image.mode
                check(record, f"size::{name}", image.size == size, {"actual": list(image.size), "expected": list(size)})
                if name in {"starter-office_R2_full-wall_actual-1x.png", "starter-office_R2_cutaway_actual-1x.png"}:
                    rgba = image.convert("RGBA")
                    corners = [rgba.getpixel((0, 0))[3], rgba.getpixel((image.width - 1, 0))[3], rgba.getpixel((0, image.height - 1))[3], rgba.getpixel((image.width - 1, image.height - 1))[3]]
                    check(record, f"transparent-corners::{name}", corners == [0, 0, 0, 0], corners)
        record["files"][name] = item

    base_validation = json.loads((ROOT / "starter-office_R2.validation.json").read_text(encoding="utf-8"))
    check(record, "connection-metrics", base_validation["status"] == "PASS" and base_validation["failed"] == 0, {"passed": base_validation["passed"], "failed": base_validation["failed"]})
    for module, module_record in base_validation["modules"].items():
        check(record, f"bottom-zero::{module}", module_record["bottom_to_floor_gap_bu"] == 0.0, module_record["bottom_to_floor_gap_bu"])
        check(record, f"seams-zero::{module}", all(item["seam_gap_bu"] == 0.0 for item in module_record["adjacent_wall_connections"]), module_record["adjacent_wall_connections"])

    r1 = Image.open(A_ROOT / "starter-office_R1_cutaway_actual-1x.png").convert("RGBA")
    r2 = Image.open(ROOT / "starter-office_R2_cutaway_actual-1x.png").convert("RGBA")
    diff = ImageChops.difference(r1, r2)
    changed = sum(1 for pixel in diff.getdata() if pixel != (0, 0, 0, 0))
    check(record, "R1-R2-pixel-change-visible", changed > 0, {"changed_pixels": changed, "total_pixels": r1.width * r1.height})

    locked = {
        "canonical_authority": {"path": str(AUTHORITY), "sha256": sha256(AUTHORITY), "expected": "6454991CE5583DACCD379D4D8434D805B4B9C477467ECBBC3376FCDA0B314928"},
        "master_handoff": {"path": str(MASTER), "sha256": sha256(MASTER), "expected": "1235BAB8828C7FBCF403A757E8803FAFE4C442299484C864BDECFD9340EEEA02"},
        "facility_projection": {"path": str(PROJECTION), "sha256": sha256(PROJECTION), "expected": "C62B37198AC9D5D79855B4C35CBEC8D146B7A3B736FB37A653F5629DEE740055"},
    }
    for name, item in locked.items():
        check(record, f"locked-hash::{name}", item["sha256"] == item["expected"], item)
    record["locked_inputs"] = locked
    record["passed"] = sum(1 for item in record["checks"] if item["pass"])
    record["failed"] = sum(1 for item in record["checks"] if not item["pass"])
    record["status"] = "PASS" if record["failed"] == 0 else "FAIL"
    (ROOT / "starter-office_R2.output-validation.json").write_text(json.dumps(record, indent=2), encoding="utf-8")
    print(json.dumps({"status": record["status"], "passed": record["passed"], "failed": record["failed"]}, indent=2))


if __name__ == "__main__":
    main()
