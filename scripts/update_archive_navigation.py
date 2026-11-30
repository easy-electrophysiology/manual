"""Add the current version selector to archived HTML without rebuilding the docs."""

import argparse
import re
import shutil
from pathlib import Path


def update_archives(site: Path) -> None:
    assets = Path(__file__).resolve().parents[1] / "book" / "assets"
    for archive in sorted((site / "versions").iterdir()):
        if not archive.is_dir() or not (archive / "index.html").exists():
            continue
        target_assets = archive / "assets"
        target_assets.mkdir(exist_ok=True)
        for name in ("version-selector.js", "version-selector.css"):
            shutil.copyfile(assets / name, target_assets / name)
        count = 0
        for page in archive.glob("*.html"):
            original = page.read_bytes()
            html = original.decode("utf-8")
            # Replace an existing selector include, so rerunning is idempotent.
            html = re.sub(r'<script\b[^>]*src=["\'][^"\']*version-selector\.js["\'][^>]*>\s*</script>\s*', '', html)
            html = re.sub(r'<link\b[^>]*href=["\'][^"\']*version-selector\.css["\'][^>]*>\s*', '', html)
            includes = (
                '<link rel="stylesheet" href="assets/version-selector.css">\n'
                f'<script defer src="assets/version-selector.js" data-version="{archive.name}"></script>\n'
            )
            if '</body>' not in html:
                raise ValueError(f"Missing closing body tag: {page}")
            html = html.replace('</body>', includes + '</body>', 1)
            updated = html.encode("utf-8")
            if updated != original:
                page.write_bytes(updated)
                count += 1
        print(f"{archive.name}: updated navigation on {count} pages")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site", type=Path, help="Published site directory containing versions/")
    update_archives(parser.parse_args().site)
