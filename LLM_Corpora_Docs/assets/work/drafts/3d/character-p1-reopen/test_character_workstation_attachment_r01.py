import re
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
ASSETS_ROOT = HERE.parents[3]
CATALOG_PATH = ASSETS_ROOT / "catalog" / "assets.yaml"
TECH_SPEC_PATH = ASSETS_ROOT / "에셋_기술_규격.md"
APPROVAL_PATH = (
    ASSETS_ROOT
    / "work"
    / "approved"
    / "3d"
    / "character-pilot"
    / "character-workstation-attachment_r01.approval.yaml"
)


def catalog_entry(catalog: str, asset_id: str) -> str:
    match = re.search(
        rf"(?ms)^  - id: {re.escape(asset_id)}\n.*?(?=^  - id: |\Z)",
        catalog,
    )
    if match is None:
        raise AssertionError(f"catalog entry not found: {asset_id}")
    return match.group(0)


class CharacterWorkstationAttachmentR01Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.approval = APPROVAL_PATH.read_text(encoding="utf-8")
        cls.catalog = CATALOG_PATH.read_text(encoding="utf-8")
        cls.entry = catalog_entry(cls.catalog, "anchor/character-workstation-attachment")
        cls.tech_spec = TECH_SPEC_PATH.read_text(encoding="utf-8")

    def test_schema_approval_records_user_request_without_approving_a_concrete_pose(self):
        self.assertIn("asset_id: anchor/character-workstation-attachment", self.approval)
        self.assertIn("approved_revision: r01", self.approval)
        self.assertIn(
            'approval_basis_quote: "캐릭터 양산에 필요한 앵커가 부족한 부분도 찾아서 수정"',
            self.approval,
        )
        self.assertIn("schema_only: true", self.approval)
        for boundary in (
            "G-connected-human-work-pose",
            "personal-PC-desk-r03-attachment-profile",
            "personal-PC-desk-r03-runtime-package",
            "runtime-registration",
        ):
            with self.subTest(boundary=boundary):
                self.assertIn(f"- {boundary}", self.approval)
                self.assertIn(f"- {boundary}", self.entry)

    def test_required_actor_and_workstation_sockets_are_complete(self):
        actor_sockets = (
            "root",
            "pelvis-seat",
            "back-contact",
            "sole.L",
            "sole.R",
            "palm.L",
            "palm.R",
            "gaze-origin",
            "gaze-forward",
            "actor-depth",
        )
        workstation_sockets = (
            "seat-surface",
            "backrest-contact",
            "floor.L",
            "floor.R",
            "keyboard.L",
            "keyboard.R",
            "monitor-target",
            "monitor-screen-normal",
            "composition-depth",
        )
        for socket in actor_sockets:
            with self.subTest(side="actor", socket=socket):
                self.assertIn(f"- {socket}", self.approval)
        for socket in workstation_sockets:
            with self.subTest(side="workstation", socket=socket):
                self.assertIn(f"- {socket}", self.approval)

        for pair in (
            "pelvis-seat: seat-surface",
            "back-contact: backrest-contact",
            "sole.L: floor.L",
            "sole.R: floor.R",
            "palm.L: keyboard.L",
            "palm.R: keyboard.R",
            "gaze-origin+gaze-forward: monitor-target+monitor-screen-normal",
        ):
            with self.subTest(pair=pair):
                self.assertIn(pair, self.approval)

    def test_direction_is_derived_from_the_workstation_forward_vector(self):
        self.assertIn("source_vector: chair-to-monitor-forward", self.approval)
        for direction in (
            "front: [0, -1]",
            "right: [1, 0]",
            "back: [0, 1]",
            "left: [-1, 0]",
        ):
            self.assertIn(direction, self.approval)
        self.assertIn("stored_direction_role: diagnostic-only", self.approval)
        self.assertIn("stored_vs_derived_mismatch: fail-closed", self.approval)

    def test_profile_revision_and_hash_compatibility_is_fail_closed(self):
        for field in (
            "pose_profile_id",
            "pose_profile_revision",
            "pose_profile_sha256",
            "character_structure_id",
            "character_structure_revision",
            "character_mesh_sha256",
            "character_rig_rest_sha256",
            "workstation_id",
            "workstation_revision",
            "workstation_attachment_revision",
            "workstation_attachment_sha256",
        ):
            with self.subTest(field=field):
                self.assertIn(f"- {field}", self.approval)
        self.assertIn("missing_or_mismatched_field: reject-profile-before-render", self.approval)

    def test_world_and_pixel_coordinates_keep_exact_density_scaling(self):
        self.assertIn("required_coordinate_spaces: [blender-world-BU, frame-local-pixel-1x]", self.approval)
        self.assertIn("pixel_2x_derivation: exact-pixel-1x-times-2", self.approval)
        self.assertIn("manual_pixel_2x_values: prohibited", self.approval)

    def test_attachment_depth_and_composition_channels_are_separate(self):
        for channel in (
            "attachment_alignment: pelvis-seat-to-seat-surface",
            "actor_depth_sort: actor-depth",
            "composition_alignment: composition-depth",
        ):
            self.assertIn(channel, self.approval)
        self.assertIn("cross_channel_coordinate_reuse: prohibited", self.approval)

    def test_contact_collision_gaze_and_occlusion_are_validated_per_frame(self):
        for rule in (
            "contact_tolerances_required_per_pair: true",
            "unexpected_collision: fail-closed",
            "gaze_must_intersect_monitor_target: true",
            "monitor_screen_normal_compatibility: required",
            "composition_order_each_token_exactly_once: true",
            "missing_or_duplicate_layer_token: fail-closed",
            "validated_states: [sit-idle, work]",
            "validation_scope: every-frame-every-supported-direction-and-density",
        ):
            self.assertIn(rule, self.approval)

    def test_catalog_adds_one_approved_schema_anchor_and_links_the_technical_spec(self):
        self.assertEqual(
            self.catalog.count("  - id: anchor/character-workstation-attachment\n"),
            1,
        )
        self.assertIn("status: approved", self.entry)
        self.assertIn("approved_revision: r01", self.entry)
        self.assertIn(
            "approval_record: ../work/approved/3d/character-pilot/character-workstation-attachment_r01.approval.yaml",
            self.entry,
        )
        self.assertIn("technical_spec: ../에셋_기술_규격.md#캐릭터-작업대-상호작용-앵커-계약", self.entry)
        self.assertIn("### 캐릭터-작업대 상호작용 앵커 계약", self.tech_spec)
        self.assertIn("`seat-surface`와 캐릭터의 `pelvis-seat`", self.tech_spec)


if __name__ == "__main__":
    unittest.main()
