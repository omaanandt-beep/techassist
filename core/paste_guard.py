"""
Paste-Guard (`core/paste_guard.py`).
Splits a multi-line or chained command blob into individual commands, runs each through
the token-based safety inspector, and proposes safer alternatives for risky patterns.
"""

import re
from typing import Any, Dict, List, Optional

from core.inspector import RISK_ORDER, _split_pipeline_and_chains, inspect_command_safety

_SAFER_ALTERNATIVES: List[tuple] = [
    (
        r"\brm\b.*(-[a-zA-Z]*r|--recursive)",
        "Use `rm -ri <target>` to prompt before each file, or move files to Trash (`trash-put <target>`) / list first with `ls -la <target>`.",
    ),
    (
        r"\b(rmdir|rd)\s+/s",
        "List matching files first with `dir /s <target>` or use `Remove-Item <target> -WhatIf` in PowerShell.",
    ),
    (
        r"\bRemove-Item\b|\bri\b",
        "Preview affected items first by appending `-WhatIf` (no files deleted until you remove `-WhatIf`).",
    ),
    (
        r"\bgit\s+push\b.*(--force|-f\b)",
        "Prefer `git push --force-with-lease` so Git refuses to overwrite commits you haven't fetched.",
    ),
    (
        r"\bgit\s+reset\s+--hard\b",
        "Back up your current work first with `git stash push -u -m backup` or `git switch -c backup-branch`.",
    ),
    (
        r"\bgit\s+clean\b",
        "Run `git clean -nd` (dry run) first to preview every untracked file that would be deleted.",
    ),
    (
        r"\b(curl|wget|irm|iwr)\b.*\|\s*(sh|bash|zsh|pwsh|powershell|iex)\b",
        "Download the script to a file first (`curl -fsSLO <url>`), read it, then execute only after verifying.",
    ),
    (
        r"\bchmod\b.*777\b",
        "Grant least-privilege permissions instead (e.g. `chmod 644` for files or `chmod 755` for directories).",
    ),
    (
        r"\bpowershell\b.*(-enc|-encodedcommand)\b",
        "Decode and inspect the base64 payload offline before executing anything.",
    ),
    (
        r"\bvssadmin\s+delete\s+shadows\b",
        "Use Disk Cleanup or `Storage Sense` to free space safely without wiping all Restore Points.",
    ),
]


def _suggest_alternative(cmd: str) -> Optional[str]:
    for pat, suggestion in _SAFER_ALTERNATIVES:
        if re.search(pat, cmd, flags=re.IGNORECASE):
            return suggestion
    return None


def _extract_commands_from_blob(blob: str) -> List[str]:
    """Splits a pasted text blob into non-comment command lines (preserving pipelines per line)."""
    commands: List[str] = []
    for raw_line in (blob or "").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or line.startswith("//") or line.startswith("::"):
            continue
        # Strip leading shell prompts like "$ " or "PS C:\> "
        line = re.sub(r"^(?:\$\s+|>\s+|PS\s+[^>]*>\s*)", "", line).strip()
        if not line:
            continue
        # Keep downloader | interpreter intact as a single reviewable unit; otherwise split on `;` / `&&`
        if re.search(r"\b(curl|wget|irm|iwr)\b.*\|", line, flags=re.IGNORECASE):
            commands.append(line)
            continue
        segments, parse_err = _split_pipeline_and_chains(line)
        if parse_err or len(segments) <= 1:
            commands.append(line)
        else:
            commands.extend(segments)
    return commands


def analyze_paste_blob(blob: str) -> Dict[str, Any]:
    """Analyzes a pasted multi-command blob and returns per-command verdicts + safer alternatives."""
    commands = _extract_commands_from_blob(blob)
    items: List[Dict[str, Any]] = []
    overall = "SAFE"

    for idx, cmd in enumerate(commands, 1):
        verdict = inspect_command_safety(cmd)
        if RISK_ORDER[verdict["level"]] > RISK_ORDER[overall]:
            overall = verdict["level"]
        alt = _suggest_alternative(cmd) if verdict["level"] in ("CAUTION", "DANGEROUS") else None
        items.append(
            {
                "index": idx,
                "command": cmd,
                "level": verdict["level"],
                "parse_ok": verdict["parse_ok"],
                "findings": verdict["findings"],
                "safer_alternative": alt,
            }
        )

    return {
        "total_commands": len(items),
        "overall_level": overall,
        "dangerous_count": sum(1 for x in items if x["level"] == "DANGEROUS"),
        "caution_count": sum(1 for x in items if x["level"] == "CAUTION"),
        "admin_count": sum(1 for x in items if x["level"] == "ADMIN"),
        "safe_count": sum(1 for x in items if x["level"] == "SAFE"),
        "items": items,
    }
