"""Behavior-first contract tests for the layered compact-rack successor."""

from __future__ import annotations

import unittest

from c3_compact_rack_layers_spec import (
    CANVAS_PIXELS_1X,
    LAYERS,
    MOUNT_BAYS_1X,
    ORIENTATIONS,
    OUTPUTS,
    PACKAGE,
    RACK_CAPACITY_U,
    REPRESENTATION_SCALES,
)


class CompactRackLayerContractTests(unittest.TestCase):
    def test_successor_preserves_stable_identity_and_two_rigid_orientations(self) -> None:
        self.assertEqual(PACKAGE["stable_asset_id"], "equipment/compact-rack")
        self.assertEqual(PACKAGE["visual_key"], "compact-rack")
        self.assertEqual(PACKAGE["logical_footprint"], [1, 1])
        self.assertEqual(tuple(ORIENTATIONS), ("o000", "o090"))

    def test_runtime_package_has_body_and_foreground_frame_at_1x_and_2x(self) -> None:
        self.assertEqual(LAYERS, ("body", "foreground-frame"))
        self.assertEqual(REPRESENTATION_SCALES, {"1x": 1, "2x": 2})
        self.assertEqual(CANVAS_PIXELS_1X, [256, 205])

    def test_each_orientation_has_exactly_one_six_u_mount_bay(self) -> None:
        self.assertEqual(RACK_CAPACITY_U, 6)
        for orientation in ORIENTATIONS:
            bays = MOUNT_BAYS_1X[orientation]
            self.assertEqual(len(bays), 1)
            self.assertEqual(bays[0]["bay_index"], 0)
            self.assertEqual(set(bays[0]), {"bay_index", "x", "y", "width", "height"})
            self.assertGreater(bays[0]["width"], 0)
            self.assertGreater(bays[0]["height"], 0)

    def test_mount_coordinates_are_top_left_offsets_from_world_origin(self) -> None:
        self.assertEqual(PACKAGE["mount_coordinate_space"], "logical-1x-top-left-offset-from-rack-world-origin")
        self.assertEqual(MOUNT_BAYS_1X["o000"], [
            {"bay_index": 0, "x": 3.392, "y": -61.403, "width": 17.92, "height": 62.261},
        ])
        self.assertEqual(MOUNT_BAYS_1X["o090"], [
            {"bay_index": 0, "x": -21.312, "y": -61.403, "width": 17.92, "height": 62.261},
        ])

    def test_successor_declares_detached_handoff_and_hash_lock_outputs(self) -> None:
        self.assertEqual(OUTPUTS["authority_sync"].name, "authority-sync.json")
        self.assertEqual(OUTPUTS["acceptance"].name, "acceptance.json")
        self.assertEqual(OUTPUTS["acceptance_sha256"].name, "acceptance.sha256")
        self.assertEqual(OUTPUTS["runtime_index"].name, "runtime-index.json")
        self.assertEqual(OUTPUTS["manifest"].name, "manifest.json")


if __name__ == "__main__":
    unittest.main()
