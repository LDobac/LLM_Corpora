"""Strictly validate Bridge Bay component documents and runtime PNG inventory."""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image


HERE = Path(__file__).resolve().parent
VALIDATION_PATH = HERE / "bridge-bay-r02p01.validation.json"
PROVENANCE_PATH = HERE / "bridge-bay-r02p01.provenance.json"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def write_json(path: Path, payload: Any) -> None:
    path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def powershell_schema_validate(document: Path, schema: Path) -> tuple[bool, str]:
    command = (
        "$document=$env:BRIDGE_SCHEMA_DOCUMENT;$schema=$env:BRIDGE_SCHEMA_AUTHORITY;"
        "try {$value=Get-Content -Raw -LiteralPath $document | Test-Json -SchemaFile $schema -ErrorAction Stop;"
        "if($value){exit 0}else{exit 2}}catch{Write-Error $_;exit 3}"
    )
    environment = os.environ.copy()
    environment["BRIDGE_SCHEMA_DOCUMENT"] = str(document)
    environment["BRIDGE_SCHEMA_AUTHORITY"] = str(schema)
    result = subprocess.run(
        ["pwsh", "-NoProfile", "-NonInteractive", "-Command", command],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        env=environment,
    )
    return result.returncode == 0, (result.stderr or result.stdout).strip()


def main() -> None:
    validation = json.loads(VALIDATION_PATH.read_text(encoding="utf-8"))
    schema = Path(validation["contract_schema"]["path"])
    failures: list[str] = []
    schema_results = []
    for record in validation["schema_documents"]:
        path = Path(record["path"])
        if sha256(path) != record["sha256"]:
            failures.append(f"schema document hash mismatch: {path}")
        passed, detail = powershell_schema_validate(path, schema)
        schema_results.append({"path": str(path), "sha256": sha256(path), "validator": "PowerShell-7-Test-Json", "dialect": "JSON-Schema-2020-12", "pass": passed, "detail": detail})
        if not passed:
            failures.append(f"strict schema validation failed: {path}: {detail}")

    png_results = []
    for record in validation["runtime_file_inventory"]:
        path = Path(record["path"])
        image = Image.open(path).convert("RGBA")
        rgba = np.asarray(image)
        actual_dimensions = list(image.size)
        transparent_rgb_zero = bool(np.all(rgba[rgba[..., 3] == 0, :3] == 0))
        passed = sha256(path) == record["sha256"] and actual_dimensions == record["dimensions"] and transparent_rgb_zero
        png_results.append({"path": str(path), "sha256": sha256(path), "dimensions": actual_dimensions, "transparent_rgb_zero": transparent_rgb_zero, "pass": passed})
        if not passed:
            failures.append(f"runtime PNG validation failed: {path}")

    runtime_dir = Path(validation["runtime_file_inventory"][0]["path"]).parent
    forbidden_masters = [str(path) for path in runtime_dir.glob("*master*")]
    if forbidden_masters:
        failures.append(f"runtime directory contains forbidden masters: {forbidden_masters}")
    index = json.loads((HERE / "bridge-bay-r02p01.integrated-package-index.json").read_text(encoding="utf-8"))
    origins = list(index["shared_origin_by_orientation_1x"].values())
    same_origin = all(abs(origins[0][axis] - origin[axis]) <= 1.0e-5 for origin in origins[1:] for axis in (0, 1))
    if not same_origin:
        failures.append(f"pixel-authoritative origin differs by orientation: {origins}")
    visual_exact = all(item["pixel_exact"] and item["alpha_exact"] and item["rgba_mae_0_to_255"] == 0 for item in validation["approved_work_alpha_over_verification"].values())
    if not visual_exact:
        failures.append("approved work decomposition is not exact")

    validation["strict_validation"] = {
        "validator": "PowerShell-7-Test-Json",
        "schema_dialect": "JSON Schema 2020-12",
        "schema_document_results": schema_results,
        "png_results": png_results,
        "forbidden_runtime_masters": forbidden_masters,
        "same_crop_and_pixel_authoritative_origin_both_orientations": same_origin,
        "approved_work_pixel_exact": visual_exact,
        "failures": failures,
    }
    validation["result"] = "PASS" if not failures else "FAIL"
    write_json(VALIDATION_PATH, validation)

    provenance = json.loads(PROVENANCE_PATH.read_text(encoding="utf-8"))
    provenance["validation"] = {"path": str(VALIDATION_PATH), "sha256": sha256(VALIDATION_PATH)}
    validator_record = {"path": str(Path(__file__).resolve()), "sha256": sha256(Path(__file__).resolve())}
    provenance["reproduction_sources"] = [item for item in provenance["reproduction_sources"] if Path(item["path"]).name != Path(__file__).name]
    provenance["reproduction_sources"].append(validator_record)
    provenance["strict_validation_result"] = validation["result"]
    write_json(PROVENANCE_PATH, provenance)
    print(json.dumps({"result": validation["result"], "schema_documents": len(schema_results), "runtime_pngs": len(png_results), "approved_work_pixel_exact": visual_exact, "failures": failures}, indent=2))
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
