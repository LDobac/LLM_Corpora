from __future__ import annotations

import subprocess
import unittest
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[1]
DOCS_LFS_ROOT = Path("LLM_Corpora_Docs")
RUNTIME_LFS_ROOT = Path("public/assets/runtime")
LARGE_RASTER_BYTES = 1024 * 1024
ALWAYS_LFS_EXTENSIONS = {
    ".blend",
    ".mp4",
    ".otf",
    ".wav",
}
LARGE_RASTER_EXTENSIONS = {".gif", ".jpeg", ".jpg", ".png", ".webp"}
RUNTIME_LARGE_BINARY_EXTENSIONS = LARGE_RASTER_EXTENSIONS | {
    ".m4a",
    ".mp3",
    ".ogg",
    ".wav",
    ".webm",
}


def git_output(*arguments: str) -> bytes:
    return subprocess.check_output(["git", *arguments], cwd=REPO_ROOT)


def tracked_paths() -> list[Path]:
    return [
        Path(raw.decode("utf-8", "surrogateescape"))
        for raw in git_output("ls-files", "-z").split(b"\0")
        if raw
    ]


def expected_lfs_paths() -> set[str]:
    expected: set[str] = set()
    for path in tracked_paths():
        full_path = REPO_ROOT / path
        if not full_path.is_file():
            continue
        extension = path.suffix.lower()
        docs_asset = path.is_relative_to(DOCS_LFS_ROOT) and (
            extension in ALWAYS_LFS_EXTENSIONS
            or (
                extension in LARGE_RASTER_EXTENSIONS
                and full_path.stat().st_size >= LARGE_RASTER_BYTES
            )
        )
        runtime_asset = (
            path.is_relative_to(RUNTIME_LFS_ROOT)
            and extension in RUNTIME_LARGE_BINARY_EXTENSIONS
            and full_path.stat().st_size >= LARGE_RASTER_BYTES
        )
        if docs_asset or runtime_asset:
            expected.add(path.as_posix())
    return expected


def lfs_index_paths() -> set[str]:
    output = git_output("lfs", "ls-files", "--name-only")
    return {
        raw.decode("utf-8", "surrogateescape").strip().replace("\\", "/")
        for raw in output.splitlines()
        if raw
    }


def attributes_for(paths: set[str]) -> dict[str, dict[str, str]]:
    process = subprocess.run(
        ["git", "check-attr", "-z", "--stdin", "filter", "diff", "merge", "text"],
        cwd=REPO_ROOT,
        input=b"".join(path.encode("utf-8", "surrogateescape") + b"\0" for path in sorted(paths)),
        capture_output=True,
        check=True,
    )
    fields = process.stdout.split(b"\0")
    result: dict[str, dict[str, str]] = {}
    for index in range(0, len(fields) - 2, 3):
        path = fields[index].decode("utf-8", "surrogateescape").replace("\\", "/")
        attribute = fields[index + 1].decode("utf-8")
        value = fields[index + 2].decode("utf-8")
        result.setdefault(path, {})[attribute] = value
    return result


class GitLfsPolicyTest(unittest.TestCase):
    def test_binary_authoring_media_and_large_rasters_are_lfs_pointers(self) -> None:
        expected = expected_lfs_paths()
        actual = lfs_index_paths()

        self.assertGreater(len(expected), 0)
        self.assertEqual(actual, expected)

        attributes = attributes_for(expected)
        for path in sorted(expected):
            with self.subTest(path=path):
                self.assertEqual(
                    attributes[path],
                    {"filter": "lfs", "diff": "lfs", "merge": "lfs", "text": "unset"},
                )

    def test_large_diffable_text_and_small_rasters_remain_in_regular_git(self) -> None:
        regular_git = {
            "LLM_Corpora_Docs/assets/prompts/reference/common-lookdev-anchor.md",
            "LLM_Corpora_Docs/assets/references/characters/character_form_anchor_c_r01.png",
            "package.json",
            "public/assets/runtime/monitor-meta/r02/monitor-meta-r02.manifest.json",
            "public/assets/runtime/ui/startup-splash/r02/llm-corpora-startup-splash-r02.webp",
        }
        attributes = attributes_for(regular_git)
        lfs_paths = lfs_index_paths()
        for path in sorted(regular_git):
            with self.subTest(path=path):
                self.assertEqual(attributes[path]["filter"], "unspecified")
                self.assertNotIn(path, lfs_paths)


if __name__ == "__main__":
    unittest.main()
