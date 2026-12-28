"""
Opt-in, reversible shell hook installer/uninstaller (`core/shell_hook.py`).

Safety invariants:
  - NEVER modifies a shell profile without writing a timestamped backup first.
  - Clearly delimited with `# >>> TechAssist Hook >>>` / `# <<< TechAssist Hook <<<`.
  - Uninstall restores the profile byte for byte (exact original content).
  - Pre-execution interception checks commands before they run and prompts
    for confirmation on `DANGEROUS` verdicts.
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
# PSReadLine Enter handler: intercepts commands before execution and confirms on DANGEROUS
if (Get-Module -ListAvailable -Name PSReadLine) {{
    Set-PSReadLineKeyHandler -Chord "Enter" -ScriptBlock {{
        $line = $null; $cursor = $null
        [Microsoft.PowerShell.PSConsoleReadLine]::GetBufferState([ref]$line, [ref]$cursor)
        $trimmed = if ($line) {{ $line.Trim() }} else {{ "" }}
        if ($trimmed -and -not $trimmed.StartsWith("techassist") -and -not $trimmed.StartsWith("Test-TechAssistCommand")) {{
            $verdict = (& techassist check $trimmed 2>$null | Out-String)
            if ($verdict -match "VERDICT:\\s*DANGEROUS") {{
                Write-Host ""
                Write-Host $verdict -ForegroundColor Red
                $ans = Read-Host "TechAssist flagged DANGEROUS. Run anyway? [y/N]"
                if ($ans -notin @("y", "Y", "yes", "YES")) {{
                    Write-Host "[TechAssist] Aborted." -ForegroundColor Yellow
                    [Microsoft.PowerShell.PSConsoleReadLine]::RevertLine()
                    [Microsoft.PowerShell.PSConsoleReadLine]::InvokePrompt()
                    return
                }}
            }}
        }}
        [Microsoft.PowerShell.PSConsoleReadLine]::AcceptLine()
    }}
}}
{HOOK_END}
"""

BASH_HOOK_BLOCK = f"""{HOOK_START}
# Opt-in helper alias
ta_check() {{
  techassist check "$*"
}}
# Pre-execution DEBUG trap: checks interactive commands before running and confirms on DANGEROUS
if [[ $- == *i* ]]; then
  shopt -s extdebug
  _ta_preexec_guard() {{
    [[ -n "${{_TA_IN_HOOK:-}}" ]] && return 0
    local cmd="${{BASH_COMMAND:-}}"
    [[ -z "$cmd" ]] && return 0
    case "$cmd" in
      techassist*|ta_check*|_ta_preexec_guard*|history*|prompt*|PROMPT_COMMAND*|'[[ '*) return 0 ;;
    esac
    _TA_IN_HOOK=1
    local out
    out="$(techassist check "$cmd" 2>/dev/null || true)"
    if [[ "$out" == *"VERDICT: DANGEROUS"* ]]; then
      printf '\\n%s\\n' "$out" >&2
      local ans=""
      read -r -p "TechAssist flagged DANGEROUS. Run anyway? [y/N] " ans </dev/tty
      if [[ "$ans" != "y" && "$ans" != "Y" && "$ans" != "yes" && "$ans" != "YES" ]]; then
        printf '[TechAssist] Aborted.\\n' >&2
        unset _TA_IN_HOOK
        return 1
      fi
    fi
    unset _TA_IN_HOOK
    return 0
  }}
  trap '_ta_preexec_guard' DEBUG
fi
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
        with open(target, "r", encoding="utf-8", newline="") as f:
            existing = f.read()
        ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        backup_path = f"{target}.techassist.bak.{ts}"
        shutil.copy2(target, backup_path)

    if HOOK_START in existing and HOOK_END in existing:
        return {"status": "already_installed", "profile": target, "backup": backup_path}

    # Marker encodes whether a separating newline was added so uninstall is byte-for-byte exact.
    sep = "\n" if existing and not existing.endswith("\n") else ""
    sep_tag = f"{HOOK_START} [sep={len(sep)}]"
    block = _hook_block_for(shell).replace(HOOK_START, sep_tag, 1)
    with open(target, "w", encoding="utf-8", newline="") as f:
        f.write(existing + sep + block)

    return {"status": "installed", "profile": target, "backup": backup_path}


def uninstall_hook(shell: str, profile_path: Optional[str] = None) -> Dict[str, str]:
    target = profile_path or default_profile_path(shell)
    if not os.path.isfile(target):
        return {"status": "not_found", "profile": target, "backup": ""}

    with open(target, "r", encoding="utf-8", newline="") as f:
        existing = f.read()

    if HOOK_START not in existing or HOOK_END not in existing:
        return {"status": "not_installed", "profile": target, "backup": ""}

    ts = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup_path = f"{target}.techassist.bak.{ts}"
    shutil.copy2(target, backup_path)

    start_i = existing.index(HOOK_START)
    end_i = existing.index(HOOK_END) + len(HOOK_END)
    # Consume the exact trailing newline written by the hook block if present
    if end_i < len(existing) and existing[end_i : end_i + 1] == "\n":
        end_i += 1
    elif end_i + 1 < len(existing) and existing[end_i : end_i + 2] == "\r\n":
        end_i += 2

    # Consume the exact separating newline added during install when present
    first_line_end = existing.find("\n", start_i)
    header = existing[start_i : first_line_end if first_line_end != -1 else end_i]
    if "[sep=1]" in header and start_i > 0 and existing[start_i - 1] == "\n":
        start_i -= 1

    updated = existing[:start_i] + existing[end_i:]
    with open(target, "w", encoding="utf-8", newline="") as f:
        f.write(updated)

    return {"status": "uninstalled", "profile": target, "backup": backup_path}
