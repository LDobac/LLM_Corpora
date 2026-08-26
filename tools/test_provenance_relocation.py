from __future__ import annotations

import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path


TOOLS_ROOT = Path(__file__).resolve().parent
REPO_ROOT = TOOLS_ROOT.parent
sys.path.insert(0, str(TOOLS_ROOT))

from provenance_relocation import (  # noqa: E402
    load_relocation_manifest,
    provenance_file_matches,
    resolve_recorded_path,
)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest().upper()


class ProvenanceRelocationTest(unittest.TestCase):
    def test_resolves_the_legacy_docs_prefix_inside_the_consolidated_repository(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            repo_root = Path(temporary)
            nested = repo_root / "LLM_Corpora_Docs" / "assets" / "source.blend"
            nested.parent.mkdir(parents=True)
            nested.write_bytes(b"blend")

            resolved = resolve_recorded_path(
                r"C:\Workspace\LLM_Corpora_Docs\assets\source.blend",
                repo_root,
            )

            self.assertEqual(resolved, nested)
            self.assertTrue(provenance_file_matches(
                r"C:\Workspace\LLM_Corpora_Docs\assets\source.blend",
                sha256(nested),
                repo_root,
            ))

    def test_resolves_repository_relative_paths_without_using_the_process_cwd(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            repo_root = Path(temporary)
            current = repo_root / "tools" / "builder.py"
            current.parent.mkdir(parents=True)
            current.write_text("current", encoding="utf-8")

            self.assertEqual(
                resolve_recorded_path("tools/builder.py", repo_root),
                current,
            )
            self.assertTrue(provenance_file_matches(
                "tools/builder.py",
                sha256(current),
                repo_root,
            ))

    def test_accepts_only_an_explicitly_locked_script_relocation(self) -> None:
        with tempfile.TemporaryDirectory() as temporary:
            repo_root = Path(temporary)
            tools_root = repo_root / "tools"
            tools_root.mkdir()
            script = tools_root / "builder.py"
            script.write_text("current", encoding="utf-8")
            manifest = {
                "schemaVersion": 1,
                "legacyDocsRoot": "C:/Workspace/LLM_Corpora_Docs",
                "relocations": [{
                    "path": "tools/builder.py",
                    "historicalSha256": [hashlib.sha256(b"historical").hexdigest().upper()],
                    "currentSha256": sha256(script),
                    "reason": "repository-consolidation",
                }],
            }
            (tools_root / "provenance-relocations.json").write_text(
                json.dumps(manifest),
                encoding="utf-8",
            )

            self.assertTrue(provenance_file_matches(
                str(script),
                hashlib.sha256(b"historical").hexdigest().upper(),
                repo_root,
            ))
            self.assertFalse(provenance_file_matches(
                str(script),
                hashlib.sha256(b"unknown").hexdigest().upper(),
                repo_root,
            ))

    def test_repository_relocation_manifest_locks_current_script_bytes(self) -> None:
        manifest = load_relocation_manifest(REPO_ROOT)

        self.assertEqual(manifest["schemaVersion"], 1)
        self.assertGreater(len(manifest["relocations"]), 0)
        for relocation in manifest["relocations"]:
            path = REPO_ROOT / relocation["path"]
            self.assertTrue(path.is_file(), relocation["path"])
            self.assertEqual(sha256(path), relocation["currentSha256"])
            self.assertTrue(relocation["historicalSha256"])

        attributes = (REPO_ROOT / ".gitattributes").read_text(encoding="utf-8")
        self.assertIn("tools/**/*.py text eol=lf", attributes)
        self.assertIn("LLM_Corpora_Docs/** -text", attributes)

    def test_active_docs_authorities_have_portable_repository_paths(self) -> None:
        prompts = REPO_ROOT / "LLM_Corpora_Docs" / "assets" / "prompts" / "reference"
        for name in (
            "character-form-anchor.md",
            "character-direction-pose-anchor.md",
        ):
            text = (prompts / name).read_text(encoding="utf-8")
            self.assertNotIn("C:\\Workspace\\LLM_Corpora_Docs", text, name)

        historical_brief = prompts / "common-lookdev-anchor.md"
        historical_hash = "109D1C4CAC4ECE990C6205E9B94D2BF70238791908030321464D49593FE54CCC"
        self.assertEqual(sha256(historical_brief), historical_hash)

        overlay = prompts / "common-lookdev-anchor.repository-relocation-r01.md"
        overlay_text = overlay.read_text(encoding="utf-8")
        self.assertIn(historical_hash, overlay_text)
        self.assertIn("LLM_Corpora_Docs/assets/work/approved/3d/common-lookdev-anchor", overlay_text)
        self.assertNotIn("C:\\Workspace\\LLM_Corpora_Docs", overlay_text)


if __name__ == "__main__":
    unittest.main()
