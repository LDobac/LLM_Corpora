from __future__ import annotations

import unittest

import bridge_bay_runtime_spec as spec


class BridgeBayRuntimeSpecTests(unittest.TestCase):
    def test_spec_is_internally_consistent(self) -> None:
        self.assertEqual([], spec.validate_spec())

    def test_package_keeps_character_out_of_default_furniture_layer(self) -> None:
        self.assertEqual("static-empty-seat", spec.DEFAULT_FURNITURE_LAYER)
        self.assertNotIn("character", spec.STATIC_ASSET_ID)
        self.assertTrue(all(asset_id.startswith("character/") for asset_id in spec.CHARACTER_ASSET_IDS.values()))

    def test_runtime_urls_and_keys_are_contract_canonical(self) -> None:
        asset_id = spec.CHARACTER_ASSET_IDS["work"]
        self.assertEqual(
            "llm.asset::character/researcher-bridge-bay-work::bridge-bay-r02p01::o090::2x",
            spec.texture_key(asset_id, "o090", "2x"),
        )
        self.assertEqual(
            "/assets/runtime/character/researcher-bridge-bay-work/bridge-bay-r02p01/"
            "character_researcher-bridge-bay-work_o090_bridge-bay-r02p01_2x.png",
            spec.runtime_url(asset_id, "o090", "2x"),
        )

    def test_every_state_has_a_revisioned_character_component(self) -> None:
        self.assertEqual(set(spec.INTERACTION_STATES), set(spec.CHARACTER_ASSET_IDS))
        self.assertEqual(len(spec.COMPONENTS), 12)

    def test_no_runtime_master_representation_exists(self) -> None:
        self.assertEqual(("1x", "2x"), spec.RESOLUTIONS)
        self.assertFalse(spec.MASTER_RUNTIME_ALLOWED)

    def test_component_plan_is_complete_and_deterministic(self) -> None:
        plan = spec.component_plan()
        self.assertEqual(12, len(plan))
        self.assertEqual("static", plan[0]["component"])
        self.assertIn("character-work", [item["component"] for item in plan])
        self.assertEqual("work-character-visible", plan[-1]["component"])
        self.assertEqual(sorted(item["component"] for item in plan), sorted(spec.COMPONENTS))


if __name__ == "__main__":
    unittest.main()
