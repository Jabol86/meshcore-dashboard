"""One-time, exact-list release cleanup requested by the repository owner.

Run only after publishing the replacement release. No branch/history rewriting.
GitHub CLI uses its own runner token; this script never reads or prints it.
"""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def api(endpoint, method="GET"):
    result = subprocess.run(["gh", "api", "--method", method, endpoint], capture_output=True, text=True)
    if result.returncode:
        if "(HTTP 404)" in result.stderr:
            return None
        raise RuntimeError(f"GitHub request failed: {method} {endpoint}: {result.stderr.strip()}")
    return json.loads(result.stdout) if result.stdout.strip() else {}


def validate_plan(plan):
    if plan.get("repository") != "Jabol86/meshcore-dashboard" or plan.get("keep_tag") != "1.7.16":
        raise ValueError("Cleanup is restricted to the approved repository and replacement tag")
    rows = plan.get("releases", [])
    if len(rows) != 16 or {row["tag"] for row in rows} != {f"1.7.{i}" for i in range(16)}:
        raise ValueError("Cleanup requires the exact 16 approved old releases")
    if len({row["id"] for row in rows}) != len(rows):
        raise ValueError("Duplicate release IDs")
    for row in rows:
        if type(row["id"]) is not int or row["id"] <= 0 or not re.fullmatch(r"[a-f0-9]{40}", row["tag_sha"]):
            raise ValueError("Invalid release identity")


def cleanup(plan, apply=False):
    validate_plan(plan)
    repo, keep = plan["repository"], plan["keep_tag"]
    version = json.loads((ROOT / "custom_components/meshcore_dashboard/manifest.json").read_text(encoding="utf8"))["version"]
    if version != keep:
        print("Cleanup is inactive for this version.")
        return
    if os.environ.get("GH_REPO", repo) != repo:
        raise ValueError("Repository mismatch")
    prefix = f"repos/{repo}"
    replacement = api(f"{prefix}/releases/tags/{keep}")
    latest = api(f"{prefix}/releases/latest")
    if not replacement or replacement["draft"] or replacement["prerelease"] or not latest or latest["id"] != replacement["id"]:
        raise RuntimeError("Replacement must be the current stable public release before cleanup")
    assets = {asset["name"]: asset for asset in replacement["assets"]}
    for name in ("meshcore_dashboard.zip", f"meshcore-dashboard-{keep}.zip", "checksums.txt"):
        digest = "sha256:" + sha256((ROOT / "dist" / name).read_bytes()).hexdigest()
        if assets.get(name, {}).get("digest") != digest:
            raise RuntimeError(f"Replacement asset missing or checksum mismatch: {name}")
    # Validate the whole allowlist before any deletion. Missing objects make
    # reruns idempotent; a moved tag or mismatched release aborts the operation.
    for row in plan["releases"]:
        release = api(f"{prefix}/releases/{row['id']}")
        ref = api(f"{prefix}/git/ref/tags/{row['tag']}")
        if release and (release["tag_name"] != row["tag"] or release["id"] == replacement["id"]):
            raise RuntimeError("Release identity changed")
        if ref and ref["object"]["sha"] != row["tag_sha"]:
            raise RuntimeError("Tag changed since inventory")
    for row in plan["releases"]:
        if apply:
            release = api(f"{prefix}/releases/{row['id']}")
            if release:
                if release["tag_name"] != row["tag"]:
                    raise RuntimeError("Release changed during cleanup")
                api(f"{prefix}/releases/{row['id']}", "DELETE")
            ref = api(f"{prefix}/git/ref/tags/{row['tag']}")
            if ref:
                if ref["object"]["sha"] != row["tag_sha"]:
                    raise RuntimeError("Tag changed during cleanup")
                api(f"{prefix}/git/refs/tags/{row['tag']}", "DELETE")
        print(f"{'Removed' if apply else 'Would remove'} release and tag {row['tag']}")
    if apply:
        for row in plan["releases"]:
            if api(f"{prefix}/releases/{row['id']}") or api(f"{prefix}/git/ref/tags/{row['tag']}"):
                raise RuntimeError("An approved old version still exists")
        print(f"Verified cleanup; kept {keep} and all branch history.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plan", required=True, type=Path)
    parser.add_argument("--apply", action="store_true", help="Delete only the approved release/tag list")
    args = parser.parse_args()
    cleanup(json.loads(args.plan.read_text(encoding="utf8")), args.apply)
