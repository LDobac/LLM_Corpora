import hashlib
import re
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
ASSETS_ROOT = HERE.parents[3]
CATALOG_PATH = ASSETS_ROOT / "catalog" / "assets.yaml"
README_PATH = ASSETS_ROOT / "README.md"
APPROVAL_PATH = (
    ASSETS_ROOT
    / "work"
    / "approved"
    / "3d"
    / "character-pilot"
    / "character-c_structure-pilot_r04.approval.yaml"
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


def catalog_entry(catalog: str, asset_id: str) -> str:
    match = re.search(
        rf"(?ms)^  - id: {re.escape(asset_id)}\n.*?(?=^  - id: |\Z)",
        catalog,
    )
    if match is None:
        raise AssertionError(f"catalog entry not found: {asset_id}")
    return match.group(0)


class CharacterCP1PromotionR04Tests(unittest.TestCase):
    def test_canonical_signatures_are_locked_for_fail_closed_consumers(self):
        approval = APPROVAL_PATH.read_text(encoding="utf-8")
        self.assertIn("canonical_signatures:", approval)
        self.assertIn(
            "mesh: 50D041E0F3988FBEFB119ED4B5C621A4ACC5608EFA4CDEC7C298A0C44FCAF92F",
            approval,
        )
        self.assertIn(
            "rig_rest: E5F4674697DA16EA2418C5501DAA8A8E0AA3AB9C7E646C7F5EE20023AF49368F",
            approval,
        )
        self.assertIn(
            "pose: 84EDB38CFC86A76AF46AA3E94746B3D68F7960099B6EC35A8F19848C0725B79D",
            approval,
        )

    def test_user_selection_promotes_g_under_the_existing_stable_asset_id(self):
        approval = APPROVAL_PATH.read_text(encoding="utf-8")
        self.assertIn("asset_id: pilot/character-c-3d-structure", approval)
        self.assertIn("approved_revision: r04", approval)
        self.assertIn("selected_candidate: G-connected-human", approval)
        self.assertIn('user_approval_quote: "G 후보 허용합니다"', approval)
        self.assertIn("source_bytes_renamed_or_modified: false", approval)

        catalog = CATALOG_PATH.read_text(encoding="utf-8")
        self.assertEqual(catalog.count("  - id: pilot/character-c-3d-structure\n"), 1)
        entry = catalog_entry(catalog, "pilot/character-c-3d-structure")
        self.assertIn("approved_revision: r04", entry)
        self.assertIn("selected_candidate: G-connected-human", entry)
        self.assertIn(
            "source: ../work/drafts/3d/character-p1-reopen/character-c_p1-G-connected-human_draft-unapproved_r04.blend",
            entry,
        )
        self.assertIn(
            "approval_record: ../work/approved/3d/character-pilot/character-c_structure-pilot_r04.approval.yaml",
            entry,
        )

    def test_promotion_is_an_additive_current_pointer_supersession(self):
        catalog = CATALOG_PATH.read_text(encoding="utf-8")
        entry = catalog_entry(catalog, "pilot/character-c-3d-structure")
        self.assertIn("approval_history:", entry)
        self.assertIn("revision: r01", entry)
        self.assertIn("status: approved-history-superseded-as-current-by-r04", entry)
        self.assertIn(
            "record: ../work/approved/3d/character-pilot/character-c_structure-pilot_r01.approval.yaml",
            entry,
        )
        self.assertIn("revision: r04", entry)
        self.assertIn("status: active", entry)
        self.assertIn("rejected_exploration_history:", entry)
        self.assertIn("revision: r03", entry)
        self.assertIn("status: rejected-preserved-not-promoted", entry)

    def test_work_runtime_personal_pc_and_bridge_bay_authorities_are_not_approved(self):
        approval = APPROVAL_PATH.read_text(encoding="utf-8")
        catalog = CATALOG_PATH.read_text(encoding="utf-8")
        entry = catalog_entry(catalog, "pilot/character-c-3d-structure")

        for boundary in (
            "work",
            "personal-PC-desk-attachment",
            "personal-PC-desk-runtime-package",
            "bridge-bay-assigned-researcher-authority-replacement",
            "final-runtime-canvas",
            "runtime-registration",
        ):
            with self.subTest(boundary=boundary):
                self.assertIn(f"- {boundary}", approval)
                self.assertIn(f"- {boundary}", entry)

        self.assertIn("current_workstation_interaction_rig: bridge-bay-r02-canonical-rig", approval)
        self.assertIn("status: unaffected", approval)
        bridge_bay_authority = (
            ASSETS_ROOT
            / "work"
            / "approved"
            / "3d"
            / "integrated-research-workstation-tf"
            / "research-seat_bridge-bay-r02.authority-supersession.yaml"
        )
        self.assertEqual(
            sha256(bridge_bay_authority),
            "86330DC11DB2EAEDD81F98EDC0431589AD44837EB729618050BA11515B061F2B",
        )

    def test_historical_and_generated_evidence_bytes_are_unchanged(self):
        immutable_evidence = {
            ASSETS_ROOT
            / "work"
            / "approved"
            / "3d"
            / "character-pilot"
            / "character-c_structure-pilot_r01.approval.yaml": "CB0B1AE62904C3083CECA5A6CED7D9F5F53FC71E1B7E3F2E338BC5F46A959E1B",
            ASSETS_ROOT
            / "work"
            / "drafts"
            / "3d"
            / "character-pilot"
            / "character-c_structure-pilot_r01.blend": "ADC1E2B09818B32F38B689CC94B4DA4FD84892E15B21A8DB24DAEAAC5FFB7CF0",
            HERE
            / "character-c_p1-expanded-exploration-decision_r03.json": "5683A1F11DFCADFEEAE8E187FDAD06168FDF6C7DF538D54F058CD942F98373D9",
            HERE
            / "character-c_p1-pareto-validation_r03.json": "E006E19284C11C2407E70BEBD9326CA1716B2210A9B5B30656873FAED5A3EC1B",
            HERE
            / "character-c_p1-connected-exploration-decision_r04.json": "169441A094195E157AE90D6D5D9FE5F21993D68EC2CCBB24B68558291D9CEA30",
            HERE
            / "character-c_p1-pareto-validation_r04.json": "7D96C309D958E8383672F38574B88E585AE4C99D05728396F1163613126025B1",
            HERE
            / "character-c_p1-pareto-validation_r04.metadata.json": "04808EE4C9B3DED8C896431698BD2F5A69F4646F79B9253DB6C5AB3D1F64FAB6",
            HERE
            / "character-c_p1-connected-determinism_r04.json": "B10DAF0C097DC171A667572D9B74062ACA93135EEFAA362A671E8FE913EBFD55",
            HERE
            / "character-c_p1-G-connected-human-visual-review_r04.json": "403F9131E874E6334EFF5BBF4C5A3A1BF10399A261C5CD2A67DE14213A5BEF97",
            HERE
            / "character-c_p1-G-connected-human-visual-review_r04.png": "A4A227261EA85FAA531DB7192DE623B70F2293E9D886AADA8277C800DEBE59D9",
            HERE
            / "character-c_p1-G-connected-human_draft-unapproved_r04.blend": "89CC81C77C5CFD558011503514C833B45619B87A9841BA38E00573431569047D",
        }
        for path, expected in immutable_evidence.items():
            with self.subTest(path=path.name):
                self.assertEqual(sha256(path), expected)

    def test_readme_records_the_exact_user_selection_and_narrow_boundary(self):
        readme = README_PATH.read_text(encoding="utf-8")
        self.assertIn('사용자 승인 원문 `G 후보 허용합니다`', readme)
        self.assertIn("work·런타임·개인 PC 책상 부착은 별도 승인", readme)


if __name__ == "__main__":
    unittest.main()
