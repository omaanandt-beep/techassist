"""
File Command Scanner (`core/file_scanner.py`).
Extracts and inspects commands from `.sh`, `.ps1`, `.bat`, `.cmd`, `Dockerfile`,
GitHub Actions `.yml`/`.yaml`, and Markdown code fences — NEVER executes them.
"""

import os
import re
from typing import Any, Dict, List, Tuple

from core.inspector import inspect_command_safety
from core.paste_guard import _suggest_alternative

SUPPORTED_EXTS = {".sh", ".ps1", ".bat", ".cmd", ".yml", ".yaml", ".md"}


def _is_dockerfile(path: str) -> bool:
    name = os.path.basename(path).lower()
    return name == "dockerfile" or name.startswith("dockerfile.")


def extract_commands_from_file(path: str, content: str) -> List[Tuple[int, str]]:
    """Returns `(line_number, command_text)` tuples extracted without executing anything."""
    ext = os.path.splitext(path)[1].lower()
    lines = content.splitlines()
    found: List[Tuple[int, str]] = []

    if ext in (".sh", ".ps1", ".bat", ".cmd"):
        for idx, raw in enumerate(lines, 1):
            line = raw.strip()
            if not line or line.startswith("#") or line.startswith("::") or line.lower().startswith("rem "):
                continue
            found.append((idx, line))
    elif _is_dockerfile(path):
        for idx, raw in enumerate(lines, 1):
            m = re.match(r"^\s*RUN\s+(.+)$", raw, flags=re.IGNORECASE)
            if m:
                found.append((idx, m.group(1).strip()))
    elif ext in (".yml", ".yaml"):
        in_run_block = False
        run_indent = 0
        for idx, raw in enumerate(lines, 1):
            stripped = raw.strip()
            indent = len(raw) - len(raw.lstrip())
            if in_run_block:
                if not stripped or indent > run_indent:
                    if stripped and not stripped.startswith("#"):
                        found.append((idx, stripped))
                    continue
                in_run_block = False
            m = re.match(r"^\s*run\s*:\s*(.*)$", raw)
            if m:
                rhs = m.group(1).strip()
                if rhs in ("|", ">", "|-", ">-"):
                    in_run_block = True
                    run_indent = indent
                elif rhs:
                    found.append((idx, rhs))
    elif ext == ".md":
        in_fence = False
        fence_lang = ""
        shell_langs = {"", "sh", "bash", "shell", "zsh", "ps1", "powershell", "pwsh", "cmd", "bat", "console"}
        for idx, raw in enumerate(lines, 1):
            stripped = raw.strip()
            if stripped.startswith("```"):
                if not in_fence:
                    in_fence = True
                    fence_lang = stripped[3:].strip().lower().split()[0] if stripped[3:].strip() else ""
                else:
                    in_fence = False
                    fence_lang = ""
                continue
            if in_fence and fence_lang in shell_langs:
                cmd = re.sub(r"^(?:\$\s+|>\s+|PS\s+[^>]*>\s*)", "", stripped).strip()
                if cmd and not cmd.startswith("#"):
                    found.append((idx, cmd))

    return found


def scan_file(path: str) -> List[Dict[str, Any]]:
    """Scans a single file and returns findings for ADMIN/CAUTION/DANGEROUS lines."""
    if not os.path.isfile(path):
        return []
    ext = os.path.splitext(path)[1].lower()
    if ext not in SUPPORTED_EXTS and not _is_dockerfile(path):
        return []
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()

    findings: List[Dict[str, Any]] = []
    for line_no, cmd in extract_commands_from_file(path, content):
        verdict = inspect_command_safety(cmd)
        if verdict["level"] in ("CAUTION", "DANGEROUS"):
            reason = verdict["findings"][0]["reason"] if verdict["findings"] else verdict["recommendation"]
            findings.append(
                {
                    "file": path.replace("\\", "/"),
                    "line": line_no,
                    "command": cmd,
                    "level": verdict["level"],
                    "reason": reason,
                    "safer_alternative": _suggest_alternative(cmd) or "Review carefully before executing.",
                }
            )
    return findings
