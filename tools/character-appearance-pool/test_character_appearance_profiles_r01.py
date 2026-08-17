from __future__ import annotations

import importlib.util
import unittest
from pathlib import Path


HERE = Path(__file__).resolve().parent
MODULE_PATH = HERE / "character_appearance_profiles_r01.py"


def load_profiles_module():
    spec = importlib.util.spec_from_file_location("character_appearance_profiles_r01", MODULE_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError("Unable to load character appearance profiles module")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class CharacterAppearanceProfilesR01Tests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.module = load_profiles_module()
        cls.profiles = cls.module.PROFILES

    def test_batch_contains_founder_plus_exactly_ten_researcher_appearances(self) -> None:
        self.assertEqual(len(self.profiles), 11)
        self.assertEqual(sum(row["role"] == "founder" for row in self.profiles), 1)
        self.assertEqual(sum(row["role"] == "researcher-appearance" for row in self.profiles), 10)

    def test_researcher_pool_has_three_female_and_seven_male_profiles(self) -> None:
        researchers = [row for row in self.profiles if row["role"] == "researcher-appearance"]
        self.assertEqual(sum(row["gender"] == "female" for row in researchers), 3)
        self.assertEqual(sum(row["gender"] == "male" for row in researchers), 7)

    def test_profile_ids_names_and_palette_recipes_are_unique(self) -> None:
        self.assertEqual(len({row["id"] for row in self.profiles}), 11)
        self.assertEqual(len({row["displayName"] for row in self.profiles}), 11)
        self.assertEqual(len({row["paletteId"] for row in self.profiles}), 11)

    def test_founder_recipe_contains_required_developer_nerd_features(self) -> None:
        founder = next(row for row in self.profiles if row["role"] == "founder")
        self.assertEqual(founder["id"], "founder-kang-dohyeon")
        self.assertEqual(founder["hairStyle"], "shaggy")
        self.assertEqual(founder["facialHair"], "bushy-beard")
        self.assertEqual(founder["eyewear"], "round")
        self.assertEqual(founder["topPattern"], "plaid")

    def test_batch_is_g_r04_actor_only_sit_work(self) -> None:
        self.assertEqual(self.module.BASE_STRUCTURE["candidateId"], "G-connected-human")
        self.assertEqual(self.module.BASE_STRUCTURE["revision"], "r04")
        self.assertEqual(
            self.module.BASE_STRUCTURE["sourceBlendSha256"],
            "89CC81C77C5CFD558011503514C833B45619B87A9841BA38E00573431569047D",
        )
        self.assertEqual(self.module.CLIP_CONTRACT, {
            "state": "work",
            "semanticName": "sit-work",
            "frameCount": 8,
            "fps": 8,
            "repeat": -1,
            "actorOnly": True,
            "furnitureMutationAllowed": False,
        })


if __name__ == "__main__":
    unittest.main()
