"""
Blast Radius Estimator (`core/blast_radius.py`).
Strictly READ-ONLY glob expansion reporting file count, total bytes, and git-tracked files.
Results are explicitly labeled as estimates (`is_estimate=True`).
"""

import glob
import os
import subprocess
from typing import Any, Dict, List, Optional, Set

MAX_MATCHED_FILES = 5000
MAX_SAMPLE_PATHS = 20


def _find_git_root(start_dir: str) -> Optional[str]:
    curr = os.path.abspath(start_dir)
    for _ in range(10):
        if os.path.isdir(os.path.join(curr, ".git")):
            return curr
        parent = os.path.dirname(curr)
        if parent == curr:
            break
        curr = parent
    return None


def _git_tracked_set(git_root: str) -> Set[str]:
    try:
        proc = subprocess.run(
            ["git", "-C", git_root, "ls-files"],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
            encoding="utf-8",
            errors="replace",
        )
        if proc.returncode != 0:
            return set()
        return {os.path.normcase(os.path.normpath(os.path.join(git_root, line.strip()))) for line in proc.stdout.splitlines() if line.strip()}
    except Exception:
        return set()


def estimate_blast_radius(pattern: str, base_dir: Optional[str] = None) -> Dict[str, Any]:
    """
    Expands a glob pattern strictly READ-ONLY inside `base_dir` (defaults to cwd).
    Returns file_count, total_bytes, git_tracked_count, sample_paths, and estimate label.
    """
    pat = (pattern or "").strip()
    root = os.path.abspath(base_dir or os.getcwd())
    if not pat:
        return {
            "pattern": "",
            "base_dir": root,
            "is_estimate": True,
            "estimate_label": "Estimate — read-only inspection only (no files modified)",
            "file_count": 0,
            "total_bytes": 0,
            "git_tracked_count": 0,
            "truncated": False,
            "sample_paths": [],
            "git_tracked_samples": [],
        }

    # Resolve relative patterns against base_dir
    full_pattern = pat if os.path.isabs(pat) else os.path.join(root, pat)
    raw_matches = glob.glob(full_pattern, recursive=True)

    # Expand matched directories read-only (capped at MAX_MATCHED_FILES)
    collected_files: List[str] = []
    truncated = False
    for match in raw_matches:
        if len(collected_files) >= MAX_MATCHED_FILES:
            truncated = True
            break
        if os.path.isfile(match):
            collected_files.append(match)
        elif os.path.isdir(match):
            for dirpath, _, filenames in os.walk(match):
                for fn in filenames:
                    collected_files.append(os.path.join(dirpath, fn))
                    if len(collected_files) >= MAX_MATCHED_FILES:
                        truncated = True
                        break
                if truncated:
                    break

    # Deduplicate normalized paths
    unique_files = sorted({os.path.normpath(p) for p in collected_files})
    total_bytes = 0
    for fp in unique_files:
        try:
            total_bytes += os.path.getsize(fp)
        except OSError:
            pass

    git_root = _find_git_root(root)
    tracked_set = _git_tracked_set(git_root) if git_root else set()
    tracked_hits = [
        fp for fp in unique_files if os.path.normcase(os.path.normpath(fp)) in tracked_set
    ]

    def _rel(fp: str) -> str:
        try:
            return os.path.relpath(fp, root)
        except ValueError:
            return fp

    return {
        "pattern": pat,
        "base_dir": root,
        "is_estimate": True,
        "estimate_label": "Estimate — read-only inspection only (no files modified)",
        "file_count": len(unique_files),
        "total_bytes": total_bytes,
        "git_tracked_count": len(tracked_hits),
        "truncated": truncated,
        "sample_paths": [_rel(p) for p in unique_files[:MAX_SAMPLE_PATHS]],
        "git_tracked_samples": [_rel(p) for p in tracked_hits[:MAX_SAMPLE_PATHS]],
    }
