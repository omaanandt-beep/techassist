"""
Opt-in, reversible shell hook installer/uninstaller (`core/shell_hook.py`).

Safety invariants:
  - NEVER modifies a shell profile without writing a timestamped backup first.
  - Clearly delimited with `# >>> TechAssist Hook >>>` / `# <<< TechAssist Hook <<<`.
  - Uninstall cleanly removes only the delimited block.
"""

import datetime
import os
import shutil
from typing import Dict, Optional

HOOK_START = "# >>> TechAssist Hook >>>"
HOOK_END = "# <<< TechAssist Hook <<<"

PS_HOOK_BLOCK = f"""{HOOK_START}
function Test-TechAssistCommand {{
    param([string]$CommandLine)
    if (-not $CommandLine) {{ return }}
    techassist check $CommandLine
}}
# Optional PSReadLine Enter warning hook: press Alt+C to check current buffer before running
if (Get-Module -ListAvailable -Name PSReadLine) {{
    Set-PSReadLineKeyHandler -Chord "Alt+c" -ScriptBlock {{
        $line = $null; $cursor = $null
        [Microsoft.PowerShell.PSConsoleReadLine]::GetBufferState([ref]$line, [ref]$cursor)
        Write-Host ""
        techassist check $line
        [Microsoft.PowerShell.PSConsoleReadLine]::InvokePrompt()
    }}
}}
{HOOK_END}
"""

BASH_HOOK_BLOCK = f"""{HOOK_START}
# Opt-in safety checker: run `ta_check "<cmd>"` or check clipboard before pasting
ta_check() {{
  techassist check "$*"
}}
{HOOK_END}
"""


def default_profile_path(shell: str) -> str:
    home = os.path.expanduser("~")
    s = shell.lower()
    if s in ("powershell", "pwsh"):
        return os.path.join(home, "Documents", "PowerShell", "Microsoft.PowerShell_profile.ps1")
    if s == "zsh":
        return os.path.join(home, ".zshrc")
    return os.path.join(home, ".bashrc")


def _hook_block_for(shell: str) -> str:
    return PS_HOOK_BLOCK if shell.lower() in ("powershell", "pwsh") else BASH_HOOK_BLOCK


def install_hook(shell: str, profile_path: Optional[str] = None) -> Dict[str, str]:
    target = profile_path or default_profile_path(shell)
    os.makedirs(os.path.dirname(os.path.abspath(target)), exist_ok=True)
    existing = ""
    backup_path = ""
    if os.path.isfile(target):
        with open(target, "r", encoding="utf-8") as f:
            existing = f.read()
        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        backup_path = f"{target}.techassist.bak.{ts}"
        shutil.copy2(target, backup_path)

    if HOOK_START in existing and HOOK_END in existing:
        return {"status": "already_installed", "profile": target, "backup": backup_path}

    sep = "\n" if existing and not existing.endswith("\n") else ""
    with open(target, "w", encoding="utf-8") as f:
        f.write(existing + sep + _hook_block_for(shell))

    return {"status": "installed", "profile": target, "backup": backup_path}


def uninstall_hook(shell: str, profile_path: Optional[str] = None) -> Dict[str, str]:
    target = profile_path or default_profile_path(shell)
    if not os.path.isfile(target):
        return {"status": "not_found", "profile": target, "backup": ""}

    with open(target, "r", encoding="utf-8") as f:
        existing = f.read()

    if HOOK_START not in existing or HOOK_END not in existing:
        return {"status": "not_installed", "profile": target, "backup": ""}

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup_path = f"{target}.techassist.bak.{ts}"
    shutil.copy2(target, backup_path)

    start_i = existing.index(HOOK_START)
    end_i = existing.index(HOOK_END) + len(HOOK_END)
    updated = (existing[:start_i] + existing[end_i:]).lstrip("\n")
    with open(target, "w", encoding="utf-8") as f:
        f.write(updated)

    return {"status": "uninstalled", "profile": target, "backup": backup_path}
