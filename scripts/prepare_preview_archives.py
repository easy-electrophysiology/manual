"""Include published archives in local builds so version switching stays local."""

import io
import json
import os
import subprocess
import tarfile
from pathlib import Path

from update_archive_navigation import update_archives


def main():
    # The publishing workflow assembles its own archives from the live branch.
    if os.environ.get("CI"):
        return
    root = Path(__file__).resolve().parents[1]
    site = root / "book" / "_site"
    versions = json.loads((root / "book" / "versions.json").read_text())
    for entry in versions[1:]:
        prefix = f"versions/{entry['version']}/"
        result = subprocess.run(
            ["git", "archive", "origin/gh-pages", prefix],
            cwd=root, capture_output=True,
        )
        if result.returncode:
            print(f"Local archive {entry['version']} unavailable; fetch origin gh-pages to enable it.")
            continue
        with tarfile.open(fileobj=io.BytesIO(result.stdout)) as archive:
            for member in archive:
                if not member.isfile():
                    continue
                target = (site / member.name).resolve()
                if not target.is_relative_to((site / prefix).resolve()):
                    raise ValueError(f"Unexpected archive path: {member.name}")
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(archive.extractfile(member).read())
    if (site / "versions").exists():
        update_archives(site)


if __name__ == "__main__":
    main()
