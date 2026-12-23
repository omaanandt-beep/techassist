"""
Fix Script Generator (`core/fix_scripts.py`).
Generates — NEVER EXECUTES — remediation scripts with:
  - Dry-run enabled by default (`$DryRun = $true` / `DRY_RUN=1`)
  - Matching rollback script
  - Integrity receipt JSON (SHA-256 hash, timestamp, executed=False)
"""

import hashlib
import json
from datetime import datetime, timezone
from typing import Any, Dict, List


def generate_fix_bundle(
    title: str,
    commands: List[str],
    shell: str = "powershell",
    rollback_commands: List[str] | None = None,
) -> Dict[str, Any]:
    """
    Returns a bundle containing `fix_script`, `rollback_script`, and `receipt`.
    Scripts are strictly generated text — NEVER executed by TechAssist.
    """
    clean_cmds = [c.strip() for c in (commands or []) if c and c.strip()]
    rb_cmds = [c.strip() for c in (rollback_commands or []) if c and c.strip()]
    sh = (shell or "powershell").lower()
    ts = datetime.now(timezone.utc).isoformat()

    if sh == "bash":
        fix_lines = [
            "#!/usr/bin/env bash",
            "set -euo pipefail",
            f"# TechAssist generated fix script: {title}",
            "# Generated ONLY — review before running.",
            "DRY_RUN=\"${DRY_RUN:-1}\"",
            "run_step() {",
            "  if [[ \"$DRY_RUN\" == \"1\" ]]; then",
            "    echo \"[DRY-RUN] $*\"",
            "  else",
            "    echo \"[RUN] $*\"",
            "    eval \"$*\"",
            "  fi",
            "}",
            "",
        ]
        for c in clean_cmds:
            safe_c = c.replace('"', '\\"')
            fix_lines.append(f"run_step \"{safe_c}\"")
        if not clean_cmds:
            fix_lines.append("echo \"No automated commands required.\"")

        rb_lines = [
            "#!/usr/bin/env bash",
            "set -euo pipefail",
            f"# TechAssist rollback script: {title}",
            "DRY_RUN=\"${DRY_RUN:-1}\"",
        ]
        if rb_cmds:
            for c in rb_cmds:
                safe_c = c.replace('"', '\\"')
                rb_lines.append(f"if [[ \"$DRY_RUN\" == \"1\" ]]; then echo \"[DRY-RUN ROLLBACK] {safe_c}\"; else {c}; fi")
        else:
            rb_lines.append("echo \"No automated rollback steps defined; restore from backup/restore point if needed.\"")
    else:
        sh = "powershell"
        fix_lines = [
            f"# TechAssist generated fix script: {title}",
            "# Generated ONLY — review carefully before running.",
            "param([switch]$Execute)",
            "$DryRun = -not $Execute  # Default: DRY-RUN ($true)",
            "",
            "function Invoke-SafeStep([string]$Command) {",
            "    if ($DryRun) {",
            "        Write-Host \"[DRY-RUN] $Command\" -ForegroundColor Cyan",
            "    } else {",
            "        Write-Host \"[RUN] $Command\" -ForegroundColor Yellow",
            "        Invoke-Expression $Command",
            "    }",
            "}",
            "",
        ]
        for c in clean_cmds:
            safe_c = c.replace("'", "''")
            fix_lines.append(f"Invoke-SafeStep '{safe_c}'")
        if not clean_cmds:
            fix_lines.append("Write-Host 'No automated commands required.'")

        rb_lines = [
            f"# TechAssist rollback script: {title}",
            "param([switch]$Execute)",
            "$DryRun = -not $Execute  # Default: DRY-RUN ($true)",
            "",
        ]
        if rb_cmds:
            for c in rb_cmds:
                safe_c = c.replace("'", "''")
                rb_lines.append(f"if ($DryRun) {{ Write-Host '[DRY-RUN ROLLBACK] {safe_c}' }} else {{ {c} }}")
        else:
            rb_lines.append("Write-Host 'No automated rollback steps defined; use System Restore or backups if needed.'")

    fix_script = "\n".join(fix_lines) + "\n"
    rollback_script = "\n".join(rb_lines) + "\n"
    fix_hash = hashlib.sha256(fix_script.encode("utf-8")).hexdigest()
    rb_hash = hashlib.sha256(rollback_script.encode("utf-8")).hexdigest()

    receipt = {
        "title": title,
        "shell": sh,
        "generated_at": ts,
        "dry_run_default": True,
        "executed": False,
        "action_count": len(clean_cmds),
        "actions": clean_cmds,
        "fix_script_sha256": fix_hash,
        "rollback_script_sha256": rb_hash,
        "note": "Generated only — TechAssist never executes remediation scripts automatically.",
    }

    return {
        "title": title,
        "shell": sh,
        "dry_run_default": True,
        "executed": False,
        "fix_script": fix_script,
        "rollback_script": rollback_script,
        "receipt": receipt,
        "receipt_json": json.dumps(receipt, indent=2),
    }
