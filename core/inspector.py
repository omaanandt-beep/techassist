"""Command Risk & Safety Inspector."""

import re
from typing import Any, Dict, List

RISK_RULES: List[Dict[str, Any]] = [
    {
        "level": "DANGEROUS",
        "pattern": r"\brm\b(?=.*(?:\s-[a-zA-Z]*r|--recursive))(?=.*(?:\s-[a-zA-Z]*f|--force))",
        "reason": "Recursively and forcibly deletes files/folders without asking or using the Recycle Bin.",
    },
    {
        "level": "DANGEROUS",
        "pattern": r"\b(rmdir|rd)\s+/[sqf]|\bdel\s+/[sqf].*/[sqf]",
        "reason": "Recursively or silently deletes Windows directories/files permanently.",
    },
    {
        "level": "DANGEROUS",
        "pattern": r"\bformat\s+[a-zA-Z]:|\bdiskpart\b|\bmkfs(\.\w+)?\b|\bdd\b.*\bof=/dev/",
        "reason": "Can erase or overwrite entire disk partitions and cause permanent data loss.",
    },
    {
        "level": "DANGEROUS",
        "pattern": r"\bgit\s+push\b.*(--force|-f\b)",
        "reason": "Overwrites remote commit history; teammates may lose commits.",
    },
    {
        "level": "DANGEROUS",
        "pattern": r"\bgit\s+reset\s+--hard\b|\bgit\s+clean\s+-[a-zA-Z]*f",
        "reason": "Permanently discards uncommitted local code changes or untracked files.",
    },
    {
        "level": "DANGEROUS",
        "pattern": r"\bvssadmin\s+delete\s+shadows\b",
        "reason": "Deletes Windows Restore Points / Volume Shadow Copies (cannot roll back afterward).",
    },
    {
        "level": "DANGEROUS",
        "pattern": r"\breg\s+delete\b",
        "reason": "Deletes Windows Registry keys; wrong keys can prevent Windows or apps from booting.",
    },
    {
        "level": "DANGEROUS",
        "pattern": r"\bchmod\b.*(-R|--recursive).*\b777\b|\bicacls\b.*/grant\b.*everyone:f",
        "reason": "Grants full read/write/execute control to everyone, severely weakening system security.",
    },
    {
        "level": "DANGEROUS",
        "pattern": r"\bpowershell\b.*(-enc|-encodedcommand)\b",
        "reason": "Executes obfuscated/base64-encoded commands — inspect the decoded script before ever running it.",
    },
    {
        "level": "CAUTION",
        "pattern": r"\bRemove-Item\b|\bdel\s+/[sqf]",
        "reason": "Deletes files or directories directly from the filesystem (bypassing Recycle Bin).",
    },
    {
        "level": "CAUTION",
        "pattern": r"-Force\b",
        "reason": "Overrides safety prompts and read-only/hidden attributes.",
    },
    {
        "level": "CAUTION",
        "pattern": r"\bStop-Process\b|\btaskkill\b|\bnet\s+stop\b|\bshutdown\b|\bRestart-Computer\b|\bStop-Computer\b",
        "reason": "Stops running apps/services or shuts down/reboots the machine (unsaved work may be lost).",
    },
    {
        "level": "CAUTION",
        "pattern": r"\b(curl|wget)\b.*\|\s*(sh|bash|zsh|pwsh|powershell|iex)\b|\birm\b.*\|\s*iex\b",
        "reason": "Downloads and executes remote code immediately without inspection — verify the source first!",
    },
    {
        "level": "ADMIN",
        "pattern": r"\bsfc\s+/scannow\b|\bDISM\b|\bchkdsk\b|\bnetsh\b|\bsudo\b|\bSet-ExecutionPolicy\b|\bmdsched\b",
        "reason": "Requires elevated Administrator/root privileges to inspect or repair system settings.",
    },
]

SAFE_EXPLANATIONS: Dict[str, str] = {
    "ipconfig": "Reads or refreshes your network adapter IP and DNS cache.",
    "ping": "Tests network reachability and latency (read-only).",
    "tracert": "Traces the network hops packets take to a destination (read-only).",
    "powercfg": "Inspects battery health, sleep state, or power settings.",
    "sfc": "Scans protected Windows system files and repairs corrupted ones.",
    "dism": "Checks or repairs the Windows OS component image.",
    "driverquery": "Lists installed device drivers (read-only).",
    "netstat": "Lists active network connections and listening ports (read-only).",
    "nvidia-smi": "Shows GPU utilization, temperature, and VRAM usage (read-only).",
    "get-psdrive": "Displays available disk storage across drives (read-only).",
    "get-physicaldisk": "Checks drive health and operational status (read-only).",
    "start-mpscan": "Runs a Windows Defender malware scan.",
    "git status": "Shows working tree status without modifying files (read-only).",
    "git diff": "Displays differences between commits/files (read-only).",
    "git pull": "Fetches and merges remote commits into your current branch.",
    "docker ps": "Lists running containers (read-only).",
    "docker info": "Displays Docker engine status and config (read-only).",
    "winget": "Installs verified software packages via Windows Package Manager.",
}

RISK_ORDER: Dict[str, int] = {"SAFE": 0, "ADMIN": 1, "CAUTION": 2, "DANGEROUS": 3}


def inspect_command_safety(command: str) -> Dict[str, Any]:
    """Analyzes a shell/PowerShell command and returns its risk rating and plain-English breakdown."""
    cmd = (command or "").strip()
    if not cmd:
        return {
            "command": "",
            "level": "SAFE",
            "findings": [],
            "explanations": [],
            "recommendation": "Paste any PowerShell, CMD, Git, or Bash command above to inspect it before running.",
        }

    highest = "SAFE"
    findings: List[Dict[str, str]] = []
    for rule in RISK_RULES:
        if re.search(rule["pattern"], cmd, flags=re.IGNORECASE):
            findings.append({"level": rule["level"], "reason": rule["reason"]})
            if RISK_ORDER[rule["level"]] > RISK_ORDER[highest]:
                highest = rule["level"]

    explanations: List[str] = []
    cmd_lower = cmd.lower()
    for token, desc in SAFE_EXPLANATIONS.items():
        if token in cmd_lower:
            explanations.append(f"`{token}` — {desc}")

    recommendations = {
        "SAFE": "Safe to run. This command is read-only or performs low-risk maintenance.",
        "ADMIN": "Generally safe system maintenance, but requires an Administrator / sudo terminal.",
        "CAUTION": "Double-check paths, service names, and URLs before executing. Back up important data first.",
        "DANGEROUS": "High risk of data loss or irreversible change! Confirm exact targets and have a backup before running.",
    }

    return {
        "command": cmd,
        "level": highest,
        "findings": findings,
        "explanations": explanations,
        "recommendation": recommendations[highest],
    }
