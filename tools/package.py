"""Compatibility entry point: build Marketplace and manual release packages."""
from release import build_release

if __name__ == "__main__":
    for artifact in build_release():
        print(artifact)
