import hashlib
import re
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
ASSETS_ROOT = HERE.parents[3]
DOCS_ROOT = ASSETS_ROOT.parent
REPO_ROOT = DOCS_ROOT.parent
CATALOG_PATH = ASSETS_ROOT / "catalog" / "assets.yaml"
README_PATH = ASSETS_ROOT / "README.md"
ACTIVATION_PATH = (
    ASSETS_ROOT
    / "work"
    / "approved"
    / "3d"
    / "personal-pc-desk"
    / "personal-pc-desk-r03.provisional-runtime-activation.yaml"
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


class PersonalPcDeskR03ProvisionalRuntimeActivationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.activation = ACTIVATION_PATH.read_text(encoding="utf-8")
        cls.catalog = CATALOG_PATH.read_text(encoding="utf-8")
        cls.entry = catalog_entry(cls.catalog, "equipment/personal-pc-desk")
        cls.readme = README_PATH.read_text(encoding="utf-8")

    def test_latest_user_decision_forbids_chair_changes_in_the_provisional_runtime_exception(self):
        self.assertIn('user_decision: "의자 변경 금지 재확인"', self.activation)
        self.assertIn("activation_kind: user-directed-provisional-hybrid-runtime-exception", self.activation)
        self.assertIn("activation_status: active-provisional-r02-furniture-r03-actor", self.activation)
        self.assertIn("chair_change_allowed: false", self.activation)
        self.assertIn("formal_runtime_approval: false", self.activation)
        self.assertIn("candidate_status_preserved: candidate-awaiting-user-work-pose-visual-review", self.activation)
        self.assertIn("candidate_manifest_runtime_accepted_preserved: false", self.activation)

    def test_activation_is_limited_to_the_founder_personal_pc_fixture(self):
        for boundary in (
            "facility_id: home",
            "item_id: home-personal-pc-desk",
            "definition_id: personal-pc-desk",
            "fixture_role: founder-workstation",
            "orientation: o000",
            "actor_id: founder",
        ):
            with self.subTest(boundary=boundary):
                self.assertIn(boundary, self.activation)

        for exclusion in (
            "other-characters",
            "other-workstations",
            "assigned-researchers",
            "bridge-bay-authority",
            "character-mass-production",
            "global-runtime-default",
        ):
            with self.subTest(exclusion=exclusion):
                self.assertIn(f"- {exclusion}", self.activation)

    def test_r03_chair_layers_are_rejected_instead_of_accepted_provisionally(self):
        for rule in (
            "status: rejected-for-runtime-use",
            "previous_provisional_acceptance: withdrawn",
            "not_resolved_by_activation: true",
            "fixture_only_changed_pixels_1x: 1371",
            "fixture_only_rgb_changed_pixels_1x: 1369",
            "formal_approval_blocker: true",
            "runtime_must_not_load_r03_furniture_layers: true",
        ):
            with self.subTest(rule=rule):
                self.assertIn(rule, self.activation)

    def test_r03_actor_source_bytes_are_preserved_without_using_its_furniture_layers(self):
        locked = {
            HERE / "personal-pc-desk-r03-candidate.blend":
                "B9F5D672C2F51D0F272713FD533E6CA6D2AC0F872C643A4DB55C7B26BAEA1337",
            REPO_ROOT
            / "public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.manifest.json":
                "AF44F49FA857A0CF79D715C7BCAB3794B6CDE1CC3785C072C3C1C55CE16778C6",
            REPO_ROOT
            / "public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03.technical-validation.json":
                "285ED7D985554C7A32CA0006A7DB64B64AC2BAEFEEF67C552CD3D64F12AE2B89",
            REPO_ROOT
            / "public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03_actual-1x-review.png":
                "763B4070E353CBC56C21631FF042D0F70A6F83A7ABB9ACC43D95995024104397",
            REPO_ROOT
            / "public/assets/runtime/equipment/personal-pc-desk/r03/personal-pc-desk-r03_work-pose-review-sheet.png":
                "8D4CD1089F18DDB062F2F96C551A5580756879CCF0192388E0B4C05BE37B6F65",
        }
        for path, expected in locked.items():
            with self.subTest(path=path.name):
                self.assertEqual(sha256(path), expected)

        for token in (
            "repository: LLM_Corpora",
            "path: LLM_Corpora_Docs/assets/work/drafts/3d/personal-pc-desk-r03/personal-pc-desk-r03-candidate.blend",
            "candidate_bytes_modified: false",
            "candidate_bytes_regenerated: false",
            "byte_drift_requires_new_activation_record: true",
            "allowed_r03_scope: G-actor-frames-and-semantic-anchors-only",
            "r03-static: forbidden",
            "r03-chair-in: forbidden",
        ):
            self.assertIn(token, self.activation)

    def test_r02_furniture_layers_are_locked_exactly(self):
        r02_root = REPO_ROOT / "public/assets/runtime/equipment/personal-pc-desk/r02"
        locked = {
            r02_root / "personal-pc-desk-r02.manifest.json":
                "DFE325F60E3C69A713F8039E7A9791AE17493BAA552AD97B328DBDE20F7FDAD7",
            r02_root / "personal-pc-desk-r02.technical-validation.json":
                "40F831C03D718C78731C03827030665D74B0D4F6323F82D9637812824336E699",
            r02_root / "personal-pc-desk_o000_static_1x.png":
                "62E54FB8163FEF70DC7AFCAF19F50CA7BA7A15ED5EE3F53D4A9B6B5EA2452C53",
            r02_root / "personal-pc-desk_o000_static_2x.png":
                "67459E5C558C145909321426244FCB79D4152ECCCA28E9D606849E26AA896A74",
            r02_root / "personal-pc-desk_o000_chair-in_1x.png":
                "B271CE5F43E3F5F8114E82F12036E0B7B2EDB66B6BD62BBCA49276AF843E6E9A",
            r02_root / "personal-pc-desk_o000_chair-in_2x.png":
                "7CD3E25CF62D0873E34E7B23A22D13E4B635A828E684FC4FF3CD00A602C01531",
        }
        for path, expected in locked.items():
            with self.subTest(path=path.name):
                self.assertEqual(sha256(path), expected)

        self.assertIn("furniture_revision: personal-pc-desk-r02", self.activation)
        self.assertIn("furniture_pixel_policy: exact-existing-r02-static-and-chair-in", self.activation)
        self.assertIn("pixel_or_layer_repartition: prohibited", self.activation)

    def test_catalog_points_to_r02_furniture_plus_scoped_r03_actor_only(self):
        self.assertEqual(self.catalog.count("  - id: equipment/personal-pc-desk\n"), 1)
        self.assertIn("status: review", self.entry)
        self.assertIn("formal_runtime_revision: personal-pc-desk-r02", self.entry)
        self.assertIn("provisional_runtime_composition: r02-furniture-plus-r03-G-actor-and-semantic-anchors", self.entry)
        self.assertIn("provisional_runtime_status: active-founder-personal-pc-only", self.entry)
        self.assertIn(
            "activation_record: ../work/approved/3d/personal-pc-desk/personal-pc-desk-r03.provisional-runtime-activation.yaml",
            self.entry,
        )
        self.assertIn("mass_production_approved: false", self.entry)
        self.assertIn("r03_chair_layers: rejected-not-loaded", self.entry)
        self.assertIn("r02_furniture_layers: exact-hash-locked", self.entry)

    def test_readme_records_the_corrected_scope_without_promoting_r03(self):
        self.assertIn("사용자의 의자 변경 금지 재확인", self.readme)
        self.assertIn("r02 가구 픽셀·레이어는 그대로 유지", self.readme)
        self.assertIn("r03에서는 G 캐릭터와 의미 앵커만", self.readme)
        self.assertIn("양산 또는 정식 런타임 승인으로 승격하지 않는다", self.readme)


if __name__ == "__main__":
    unittest.main()
