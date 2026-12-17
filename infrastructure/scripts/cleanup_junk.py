"""Python cleanup utility to remove junk, IDE, OS, placeholder, and duplicate legacy files."""

from __future__ import annotations

import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

EXACT_FILES = [
    ROOT / "public" / "placeholder-logo.png",
    ROOT / "public" / "placeholder-logo.svg",
    ROOT / "public" / "placeholder-user.jpg",
    ROOT / "public" / "placeholder.jpg",
    ROOT / "public" / "placeholder.svg",
]

EXACT_DIRS = [
    ROOT / "backend",
    ROOT / "ml" / "Ethereum-Fraud-Detection-main" / ".idea",
    ROOT / "ml" / "labelled-datasets-main",
]

REMOVED: list[str] = []

for p in EXACT_FILES:
    if p.exists():
        p.unlink()
        REMOVED.append(str(p.relative_to(ROOT)))

for d in EXACT_DIRS:
    if d.exists():
        shutil.rmtree(d)
        REMOVED.append(str(d.relative_to(ROOT)) + "/")

for pattern in ("**/.DS_Store", "**/Thumbs.db"):
    for match in ROOT.glob(pattern):
        if "node_modules" in match.parts:
            continue
        match.unlink()
        REMOVED.append(str(match.relative_to(ROOT)))

for cache_name in ("__pycache__", ".pytest_cache"):
    for d in ROOT.rglob(cache_name):
        if "node_modules" in d.parts or ".next" in d.parts:
            continue
        shutil.rmtree(d, ignore_errors=True)
        REMOVED.append(str(d.relative_to(ROOT)) + "/")

print(f"Removed {len(REMOVED)} junk files/directories:")
for item in REMOVED:
    print(f"  - {item}")