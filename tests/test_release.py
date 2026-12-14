from hashlib import sha256
import importlib.util
import json
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("release_builder", ROOT / "tools/release.py")
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)


def test_marketplace_zip_has_component_at_root(tmp_path):
    marketplace, manual, checksums = release.build_release(tmp_path)
    hacs = json.loads((ROOT / "hacs.json").read_text())
    assert hacs["zip_release"] is True and hacs["filename"] == marketplace.name
    with ZipFile(marketplace) as archive:
        assert "__init__.py" in archive.namelist()
        manifest = json.loads(archive.read("manifest.json"))
        assert manifest["domain"] == "meshcore_dashboard"
        assert manifest["version"] == json.loads((ROOT / "custom_components/meshcore_dashboard/manifest.json").read_text(encoding="utf8"))["version"]
        assert "frontend/meshcore-dashboard-loader.js" in archive.namelist()
        assert "frontend/network-map.js" in archive.namelist()
        assert archive.read("frontend/fonts/InterVariable.woff2").startswith(b"wOF2")
        assert b"SIL OPEN FONT LICENSE" in archive.read("frontend/fonts/Inter-LICENSE.txt")
        assert not any(name.startswith("custom_components/") or "__pycache__" in name or name.endswith(".pyc") or ".." in name.split("/") for name in archive.namelist())
    with ZipFile(manual) as archive:
        assert "custom_components/meshcore_dashboard/manifest.json" in archive.namelist()
        assert "docs/INSTALL-PL.md" in archive.namelist()
        assert "docs/INSTALL-EN.md" in archive.namelist()
        for name in ("icon.png", "icon@2x.png", "dark_icon.png", "dark_icon@2x.png"):
            assert f"custom_components/meshcore_dashboard/brand/{name}" in archive.namelist()
    sums = checksums.read_text()
    for file in (marketplace, manual):
        assert f"{sha256(file.read_bytes()).hexdigest()}  {file.name}" in sums


def test_packages_are_deterministic(tmp_path):
    first = release.build_release(tmp_path / "first")
    second = release.build_release(tmp_path / "second")
    assert [file.read_bytes() for file in first] == [file.read_bytes() for file in second]
