"""Record two independent numeric signatures for G-connected-human r04."""
from __future__ import annotations

import json
import sys
from pathlib import Path


HERE = Path(__file__).resolve().parent
VALIDATION = HERE / "character-c_p1-pareto-validation_r04.json"
OUTPUT = HERE / "character-c_p1-connected-determinism_r04.json"


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("usage: record_character_c_p1_connected_determinism_r04.py FIRST_SIGNATURE")
    first = sys.argv[1].upper()
    data = json.loads(VALIDATION.read_text(encoding="utf-8"))
    second = data["determinism"]["numeric_signature_sha256"]
    result = {
        "schema_version": 1,
        "asset_id": "pilot/character-c-p1-G-connected-human-r04",
        "independent_full_runs": 2,
        "numeric_signature_run_1": first,
        "numeric_signature_run_2": second,
        "numeric_signature_identical": first == second,
        "comparison_scope": "numeric validation payload; PNG and blend hashes remain provenance only",
        "approval_boundary": "draft-unapproved; no P1/P2/catalog/runtime promotion",
    }
    OUTPUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"DETERMINISM_IDENTICAL={result['numeric_signature_identical']}")
    print(f"DETERMINISM_OUTPUT={OUTPUT}")


if __name__ == "__main__":
    main()
