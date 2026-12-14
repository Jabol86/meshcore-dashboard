from copy import deepcopy
from hashlib import sha256
import importlib.util
import json
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("cleanup_releases", ROOT / "tools/cleanup_releases.py")
cleanup = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cleanup)


@pytest.fixture
def fake_github(tmp_path, monkeypatch):
    plan = json.loads((ROOT / ".github/release-cleanup-1.7.16.json").read_text())
    manifest = tmp_path / "custom_components/meshcore_dashboard/manifest.json"
    manifest.parent.mkdir(parents=True)
    manifest.write_text('{"version":"1.7.16"}')
    (tmp_path / "dist").mkdir()
    assets = []
    for name in ("meshcore_dashboard.zip", "meshcore-dashboard-1.7.16.zip", "checksums.txt"):
        content = name.encode()
        (tmp_path / "dist" / name).write_bytes(content)
        assets.append({"name": name, "digest": "sha256:" + sha256(content).hexdigest()})
    keep = {"id": 999999999, "tag_name": "1.7.16", "draft": False, "prerelease": False, "assets": assets}
    prefix = "repos/Jabol86/meshcore-dashboard"
    state = {f"{prefix}/releases/latest": keep, f"{prefix}/releases/tags/1.7.16": keep}
    for row in plan["releases"]:
        state[f"{prefix}/releases/{row['id']}"] = {"id": row["id"], "tag_name": row["tag"]}
        state[f"{prefix}/git/ref/tags/{row['tag']}"] = {"object": {"sha": row["tag_sha"]}}
    deleted = []

    def api(endpoint, method="GET"):
        if method == "DELETE":
            deleted.append(endpoint)
            state.pop(endpoint.replace("/git/refs/", "/git/ref/"), None)
            return {}
        return deepcopy(state.get(endpoint))

    monkeypatch.setattr(cleanup, "ROOT", tmp_path)
    monkeypatch.setattr(cleanup, "api", api)
    monkeypatch.setenv("GH_REPO", plan["repository"])
    return plan, state, deleted, manifest


def test_dry_run_never_deletes(fake_github):
    plan, _, deleted, _ = fake_github
    cleanup.cleanup(plan)
    assert deleted == []


def test_apply_removes_exact_old_list_and_is_idempotent(fake_github):
    plan, state, deleted, _ = fake_github
    cleanup.cleanup(plan, apply=True)
    assert len(deleted) == 32
    assert all("/heads/" not in endpoint for endpoint in deleted)
    assert state["repos/Jabol86/meshcore-dashboard/releases/latest"]["tag_name"] == "1.7.16"
    cleanup.cleanup(plan, apply=True)
    assert len(deleted) == 32


def test_missing_replacement_package_blocks_every_deletion(fake_github):
    plan, state, deleted, _ = fake_github
    state["repos/Jabol86/meshcore-dashboard/releases/tags/1.7.16"]["assets"].pop()
    with pytest.raises(RuntimeError, match="asset"):
        cleanup.cleanup(plan, apply=True)
    assert deleted == []


def test_moved_old_tag_blocks_every_deletion(fake_github):
    plan, state, deleted, _ = fake_github
    state[f"repos/Jabol86/meshcore-dashboard/git/ref/tags/{plan['releases'][-1]['tag']}"]["object"]["sha"] = "0" * 40
    with pytest.raises(RuntimeError, match="Tag changed"):
        cleanup.cleanup(plan, apply=True)
    assert deleted == []


def test_future_version_never_performs_cleanup(fake_github):
    plan, _, deleted, manifest = fake_github
    manifest.write_text('{"version":"1.7.17"}')
    cleanup.cleanup(plan, apply=True)
    assert deleted == []


def test_foreign_repo_or_changed_plan_is_rejected(fake_github, monkeypatch):
    plan, _, deleted, _ = fake_github
    monkeypatch.setenv("GH_REPO", "someone/other-repository")
    with pytest.raises(ValueError, match="Repository mismatch"):
        cleanup.cleanup(plan, apply=True)
    with pytest.raises(ValueError):
        cleanup.validate_plan({**plan, "keep_tag": "1.7.15"})
    assert deleted == []
