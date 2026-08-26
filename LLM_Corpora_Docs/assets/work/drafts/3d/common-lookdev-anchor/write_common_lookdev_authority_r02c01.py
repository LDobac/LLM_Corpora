from __future__ import annotations

import hashlib
from pathlib import Path


HERE = Path(__file__).resolve().parent
DOCS_ROOT = HERE.parents[4]
ORIGINAL = DOCS_ROOT / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02.production-material-authority.yaml"
OUTPUT = DOCS_ROOT / "assets/work/approved/3d/common-lookdev-anchor/common-lookdev-anchor_r02c01.production-material-authority.yaml"
ORIGINAL_SHA256 = "2D1D289B38DFA8340938A981917ECFEB003F2ED81E552A640A01571DB389F115"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def main() -> None:
    if sha256(ORIGINAL) != ORIGINAL_SHA256:
        raise RuntimeError("The locked invalid r02 authority record changed; refusing to generate a correction.")

    text = ORIGINAL.read_text(encoding="utf-8")
    text = text.replace("authority_revision: r02\n", "authority_revision: r02c01\n", 1)
    marker = "promotion_result: PASS\n\npromotion_decision:"
    correction = f"""promotion_result: PASS

correction:
  kind: compatible-record-syntax-correction
  scope: yaml-syntax-only
  superseded_record_path: ./common-lookdev-anchor_r02.production-material-authority.yaml
  superseded_record_sha256: {ORIGINAL_SHA256}
  superseded_record_disposition: preserved-invalid-YAML-history-do-not-edit
  parser_defect: non-circularity-entry-missing-colon-and-value
  canonical_contract_changed: false
  approved_pixel_or_scene_bytes_changed: false
  consumer_package_bytes_changed: false
  consumer_hash_rewrite_required: false
  authority_pointer_update_required: true

promotion_decision:"""
    if marker not in text:
        raise RuntimeError("Correction insertion marker not found.")
    text = text.replace(marker, correction, 1)

    broken = """non_circularity:
  consumer_records_reference_only-the-prior-scoped-R2-input
  consumer_records_modified_by_this_promotion: false
  this_record_hashed_by_itself: false
  activation_rule: this-detached-record-plus-the-exact-canonical-contract-hashes-above
  mutation_rule: any-canonical-material-camera-light-bevel-alpha-or-shadow-contract-byte-change-requires-a-new-revision-and-authority-record
"""
    fixed = """non_circularity:
  consumer_reference_input: prior-scoped-R2-input
  consumer_records_modified_by_this_promotion: false
  consumer_records_modified_by_this_correction: false
  this_record_hashed_by_itself: false
  activation_rule: this-corrected-detached-record-plus-the-exact-canonical-contract-hashes-above
  mutation_rule: any-canonical-material-camera-light-bevel-alpha-or-shadow-contract-byte-change-requires-a-new-revision-and-authority-record
"""
    if broken not in text:
        raise RuntimeError("Known invalid non_circularity block not found.")
    text = text.replace(broken, fixed, 1)

    OUTPUT.write_text(text, encoding="utf-8", newline="\n")
    print(f"{OUTPUT}\n{sha256(OUTPUT)}")


if __name__ == "__main__":
    main()
