"""Build deterministic Marketplace and manual-install release assets."""
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = "meshcore_dashboard"


def add(archive, file, name):
    info = ZipInfo(name, (2026, 1, 1, 0, 0, 0))
    info.create_system = 3
    info.compress_type = ZIP_DEFLATED
    info.external_attr = 0o100644 << 16
    archive.writestr(info, file.read_bytes())


def build_release(output=None):
    component = ROOT / "custom_components" / DOMAIN
    version = json.loads((component / "manifest.json").read_text(encoding="utf8"))["version"]
    output = Path(output) if output else ROOT / "dist"
    output.mkdir(parents=True, exist_ok=True)
    files = [file for file in sorted(component.rglob("*")) if file.is_file() and not any(part.startswith(".") or part == "__pycache__" for part in file.relative_to(component).parts) and file.suffix not in (".pyc", ".pyo") and file.resolve().is_relative_to(component.resolve())]
    marketplace = output / f"{DOMAIN}.zip"
    manual = output / f"meshcore-dashboard-{version}.zip"
    with ZipFile(marketplace, "w") as archive:
        for file in files:
            add(archive, file, file.relative_to(component).as_posix())
        add(archive, ROOT / "LICENSE", "LICENSE")
    with ZipFile(manual, "w") as archive:
        for file in files:
            add(archive, file, file.relative_to(ROOT).as_posix())
        for name in ("README.md", "LICENSE", "hacs.json", "docs/INSTALL-PL.md", "docs/INSTALL-EN.md", "docs/API.md", "docs/RELEASE-NOTES.md"):
            add(archive, ROOT / name, name)
    checksums = output / "checksums.txt"
    checksums.write_bytes("".join(f"{sha256(file.read_bytes()).hexdigest()}  {file.name}\n" for file in (marketplace, manual)).encode("utf8"))
    return marketplace, manual, checksums


if __name__ == "__main__":
    for file in build_release():
        print(file)
