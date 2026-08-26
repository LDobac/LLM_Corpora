from __future__ import annotations

import subprocess
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]


def is_ignored(path: str) -> bool:
    result = subprocess.run(
        ["git", "check-ignore", "--no-index", "-q", "--", path],
        cwd=REPO_ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=False,
    )
    if result.returncode not in (0, 1):
        raise RuntimeError(f"git check-ignore failed for {path}: {result.returncode}")
    return result.returncode == 0


class RepositoryHygieneTest(unittest.TestCase):
    def test_generated_and_machine_local_files_are_ignored(self) -> None:
        ignored = (
            "node_modules/package.json",
            "dist/index.html",
            "coverage/index.html",
            "artifacts/render.png",
            ".pnpm-store/cache/index.json",
            "pnpm-lock.yaml",
            "pnpm-workspace.yaml",
            "tools/__pycache__/module.cpython-313.pyc",
            "LLM_Corpora_Docs/tools/__pycache__/module.pyo",
            "tools/.pytest_cache/v/cache/nodeids",
            "debug.log",
            "LLM_Corpora_Docs/assets/.thumbnails/cache.db",
            ".tmp/work/output.bin",
            "LLM_Corpora_Docs/assets/work/model.blend1",
            "LLM_Corpora_Docs/assets/work/model.blend10",
            ".env",
            ".env.production",
            "Thumbs.db",
            "LLM_Corpora_Docs/Desktop.ini",
            "LLM_Corpora_Docs/.DS_Store",
            "notes.swp",
            "notes.swo",
            "notes.md~",
        )
        for path in ignored:
            with self.subTest(path=path):
                self.assertTrue(is_ignored(path), path)

    def test_root_generated_directories_do_not_hide_docs_content(self) -> None:
        visible = (
            "LLM_Corpora_Docs/artifacts/research-note.md",
            "LLM_Corpora_Docs/dist/distribution-design.md",
            "LLM_Corpora_Docs/coverage/coverage-design.md",
            "LLM_Corpora_Docs/pnpm-lock.yaml",
            ".env.example",
            "tools/source.blend",
            "notes.md",
        )
        for path in visible:
            with self.subTest(path=path):
                self.assertFalse(is_ignored(path), path)

    def test_no_tracked_file_is_hidden_by_ignore_rules(self) -> None:
        result = subprocess.run(
            ["git", "ls-files", "-ci", "--exclude-standard"],
            cwd=REPO_ROOT,
            capture_output=True,
            text=True,
            check=True,
        )
        self.assertEqual(result.stdout.strip(), "")


if __name__ == "__main__":
    unittest.main()
