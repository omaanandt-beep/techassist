"""Static check banning hardcoded root-relative asset paths in /web source."""

import os
import re

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WEB_ROOT = os.path.join(PROJECT_ROOT, "web")

# Matches src="/foo.png", href="/favicon.svg", url(/bg.png), etc.
_BANNED_RE = re.compile(
    r"""(?:src|href)\s*=\s*["']/(?!_next/)[^"']+\.(?:png|jpe?g|svg|webp|ico|gif|woff2?|ttf)["']|url\(\s*["']?/(?!_next/)[^"')]+["']?\s*\)""",
    re.IGNORECASE,
)


def test_no_hardcoded_root_asset_paths_in_web():
    violations = []
    for sub in ("app", "components"):
        base = os.path.join(WEB_ROOT, sub)
        if not os.path.isdir(base):
            continue
        for root, _, files in os.walk(base):
            for fname in files:
                if not fname.endswith((".ts", ".tsx", ".css", ".js", ".jsx")):
                    continue
                fpath = os.path.join(root, fname)
                with open(fpath, "r", encoding="utf-8") as f:
                    for lineno, line in enumerate(f, start=1):
                        if _BANNED_RE.search(line):
                            rel = os.path.relpath(fpath, PROJECT_ROOT)
                            violations.append(f"{rel}:{lineno}: {line.strip()}")
    assert not violations, (
        "Hardcoded root-relative asset path(s) found (use withBase() from @/lib/assets):\n"
        + "\n".join(violations)
    )
