"""Extract the immutable pre-optimization runtime source snapshot from Git."""

from __future__ import annotations

import argparse
import io
import subprocess
import tarfile
from pathlib import Path, PurePosixPath


REPO_ROOT = Path(__file__).resolve().parents[2]
SOURCE_COMMIT = "cabc0d00eff37770cb5759d36795c33a53ffbdb2"
DEFAULT_PATHS = ("public/assets/runtime",)


def extract_snapshot(output_root: Path, paths: tuple[str, ...] = DEFAULT_PATHS) -> None:
    destination = output_root.resolve()
    if destination.exists() and any(destination.iterdir()):
        raise RuntimeError(f"Source snapshot destination must be empty: {destination}")
    destination.mkdir(parents=True, exist_ok=True)

    archive = subprocess.run(
        ["git", "archive", "--format=tar", SOURCE_COMMIT, "--", *paths],
        cwd=REPO_ROOT,
        capture_output=True,
        check=True,
    ).stdout
    with tarfile.open(fileobj=io.BytesIO(archive), mode="r:") as source:
        members = source.getmembers()
        if not members:
            raise RuntimeError("Pinned runtime source snapshot contains no requested files.")
        for member in members:
            relative = PurePosixPath(member.name)
            if relative.is_absolute() or ".." in relative.parts or member.issym() or member.islnk():
                raise RuntimeError(f"Unsafe runtime source archive member: {member.name}")
        source.extractall(destination, members=members, filter="data")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--output-root",
        required=True,
        type=Path,
        help="Empty destination directory. Generators consume its nested public tree.",
    )
    parser.add_argument(
        "--path",
        action="append",
        dest="paths",
        help="Optional repository path to extract; repeat for a reduced diagnostic snapshot.",
    )
    return parser.parse_args()


def main() -> None:
    arguments = parse_args()
    extract_snapshot(arguments.output_root, tuple(arguments.paths or DEFAULT_PATHS))
    print(f"sourceCommit={SOURCE_COMMIT}")
    print(f"sourcePublicRoot={(arguments.output_root.resolve() / 'public').as_posix()}")


if __name__ == "__main__":
    main()
