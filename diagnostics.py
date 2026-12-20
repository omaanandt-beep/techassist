"""
TechAssist — Deterministic Error Log Decoder, Command Safety Inspector & Guided Diagnostic Trees.
Provides offline, zero-hallucination troubleshooting capabilities that complement FAQ retrieval.
"""

import re
from typing import Any, Dict, List, Optional


# ---------------------------------------------------------------------------
# 1. Error Log / Stop Code / Traceback Decoder
# ---------------------------------------------------------------------------
ERROR_SIGNATURES: List[Dict[str, Any]] = [
    {
        "id": "bsod_memory_mgmt",
        "name": "BSOD: MEMORY_MANAGEMENT (0x0000001A)",
        "category": "Windows BSOD",
        "severity": "Critical",
        "patterns": [r"MEMORY_MANAGEMENT", r"0x0000001A"],
        "root_cause": "Corrupted RAM paging, faulty memory stick, unstable XMP/EXPO overclock, or corrupt system files.",
        "steps": [
            "Disable XMP/EXPO or any RAM overclock in BIOS and test stability.",
            "Run Windows Memory Diagnostic (`mdsched.exe`) or MemTest86 overnight.",
            "Run `sfc /scannow` and `DISM /Online /Cleanup-Image /RestoreHealth` as Administrator.",
            "If errors appear, test one RAM stick at a time to isolate the faulty DIMM.",
        ],
        "commands": ["mdsched.exe", "sfc /scannow", "DISM /Online /Cleanup-Image /RestoreHealth"],
    },
    {
        "id": "bsod_irql",
        "name": "BSOD: IRQL_NOT_LESS_OR_EQUAL (0x0000000A)",
        "category": "Windows BSOD",
        "severity": "Critical",
        "patterns": [r"IRQL_NOT_LESS_OR_EQUAL", r"0x0000000A"],
        "root_cause": "A kernel-mode driver or antivirus tried to access invalid memory at an elevated interrupt level.",
        "steps": [
            "Note any `.sys` filename shown on the crash screen or inspect `C:\\Windows\\Minidump` with BlueScreenView.",
            "Update GPU, Wi-Fi, and chipset drivers from your laptop/motherboard vendor.",
            "Uninstall recently added VPN, RGB, or third-party antivirus software.",
            "Run `sfc /scannow` to repair damaged core OS files.",
        ],
        "commands": ["sfc /scannow", "driverquery /v /fo table"],
    },
    {
        "id": "bsod_critical_process",
        "name": "BSOD: CRITICAL_PROCESS_DIED (0x000000EF)",
        "category": "Windows BSOD",
        "severity": "Critical",
        "patterns": [r"CRITICAL_PROCESS_DIED", r"0x000000EF"],
        "root_cause": "An essential Windows process crashed due to corrupted system files, failing SSD, or a bad update.",
        "steps": [
            "Boot into Windows Recovery Environment (WinRE) → Troubleshoot → Advanced Options.",
            "Uninstall the latest quality/feature update if the crash started right after updating.",
            "Run `sfc /scannow` and `DISM /Online /Cleanup-Image /RestoreHealth`.",
            "Check SSD health using CrystalDiskInfo or `chkdsk C: /f /r`.",
        ],
        "commands": ["DISM /Online /Cleanup-Image /RestoreHealth", "sfc /scannow"],
    },
    {
        "id": "bsod_page_fault",
        "name": "BSOD: PAGE_FAULT_IN_NONPAGED_AREA (0x00000050)",
        "category": "Windows BSOD",
        "severity": "Critical",
        "patterns": [r"PAGE_FAULT_IN_NONPAGED_AREA", r"0x00000050"],
        "root_cause": "Invalid system memory reference, typically caused by buggy drivers, failing RAM, or NTFS corruption.",
        "steps": [
            "Check disk integrity with `chkdsk C: /f` (requires reboot).",
            "Test RAM with `mdsched.exe`.",
            "Temporarily disable third-party antivirus or Core Isolation (Memory Integrity) if triggered by an older driver.",
        ],
        "commands": ["chkdsk C: /f", "mdsched.exe"],
    },
    {
        "id": "bsod_dpc_watchdog",
        "name": "BSOD: DPC_WATCHDOG_VIOLATION (0x00000133)",
        "category": "Windows BSOD",
        "severity": "High",
        "patterns": [r"DPC_WATCHDOG_VIOLATION", r"0x00000133"],
        "root_cause": "A driver (often SSD firmware, GPU, or Wi-Fi) froze longer than the allowed watchdog timeout.",
        "steps": [
            "Update your NVMe/SATA SSD firmware using the manufacturer tool (Samsung Magician, WD Dashboard, etc.).",
            "Clean-install the latest GPU driver (use DDU in Safe Mode if recurring).",
            "Update Wi-Fi/Bluetooth drivers and disable Fast Startup in Control Panel.",
        ],
        "commands": ["powercfg -h off", "sfc /scannow"],
    },
    {
        "id": "bsod_whea",
        "name": "BSOD: WHEA_UNCORRECTABLE_ERROR (0x00000124)",
        "category": "Windows BSOD",
        "severity": "Critical",
        "patterns": [r"WHEA_UNCORRECTABLE_ERROR", r"0x00000124"],
        "root_cause": "Hardware-level error — usually unstable CPU overclock/undervolt, overheating, or failing NVMe SSD.",
        "steps": [
            "Reset BIOS to Optimized Defaults immediately (remove CPU undervolt/overclock).",
            "Monitor CPU/GPU temperatures under load; clean dust vents if above 90°C.",
            "Update motherboard BIOS and check SSD S.M.A.R.T. health.",
        ],
        "commands": ["Get-PhysicalDisk | Select-Object FriendlyName, HealthStatus, OperationalStatus"],
    },
    {
        "id": "bsod_driver_power",
        "name": "BSOD: DRIVER_POWER_STATE_FAILURE (0x0000009F)",
        "category": "Windows BSOD",
        "severity": "High",
        "patterns": [r"DRIVER_POWER_STATE_FAILURE", r"0x0000009F"],
        "root_cause": "A driver failed to transition cleanly during Sleep, Hibernate, or Wake (common on Windows 11 Modern Standby).",
        "steps": [
            "Update chipset, GPU, and network adapter drivers.",
            "In Device Manager → Network Adapter → Power Management, uncheck 'Allow the computer to turn off this device'.",
            "Disable Fast Startup in Power Options.",
        ],
        "commands": ["powercfg /lastwake", "powercfg /energy"],
    },
    {
        "id": "win_dll_missing",
        "name": "Windows Error: Missing VCRUNTIME140 / MSVCP140 DLL",
        "category": "Windows Apps",
        "severity": "Medium",
        "patterns": [r"VCRUNTIME140", r"MSVCP140", r"api-ms-win-crt", r"dll was not found"],
        "root_cause": "Microsoft Visual C++ Redistributable runtime libraries are missing or corrupted.",
        "steps": [
            "Do NOT download random `.dll` files from third-party websites.",
            "Install both the **x64** and **x86** latest Visual C++ 2015–2022 Redistributable packages from Microsoft.",
            "Restart your PC and relaunch the application.",
        ],
        "commands": ["winget install Microsoft.VCRedist.2015+.x64", "winget install Microsoft.VCRedist.2015+.x86"],
    },
    {
        "id": "win_exec_policy",
        "name": "PowerShell ExecutionPolicy Restriction",
        "category": "Developer / Windows",
        "severity": "Medium",
        "patterns": [r"running scripts is disabled", r"UnauthorizedAccess", r"PSSecurityException", r"ExecutionPolicy"],
        "root_cause": "Windows PowerShell blocks unsigned local scripts (like `.venv\\Scripts\\Activate.ps1`) by default.",
        "steps": [
            "Allow locally created scripts for your current user only (safe, reversible).",
            "Alternatively, run scripts with the `.bat` / Command Prompt activator instead of PowerShell.",
        ],
        "commands": ["Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser"],
    },
    {
        "id": "dns_nxdomain",
        "name": "Network Error: DNS_PROBE_FINISHED_NXDOMAIN / ERR_NAME_NOT_RESOLVED",
        "category": "Networking",
        "severity": "Medium",
        "patterns": [r"DNS_PROBE_FINISHED_NXDOMAIN", r"ERR_NAME_NOT_RESOLVED", r"NXDOMAIN"],
        "root_cause": "Your computer cannot resolve the domain name to an IP address due to stale DNS cache or ISP DNS outage.",
        "steps": [
            "Check for typos in the URL and test another website.",
            "Flush your local DNS cache and renew your IP lease.",
            "Switch DNS servers to Cloudflare (`1.1.1.1`) or Google (`8.8.8.8`).",
        ],
        "commands": ["ipconfig /flushdns; ipconfig /release; ipconfig /renew", "ping -n 4 1.1.1.1"],
    },
    {
        "id": "py_module_not_found",
        "name": "Python: ModuleNotFoundError / ImportError",
        "category": "Python / Dev",
        "severity": "Medium",
        "patterns": [r"ModuleNotFoundError", r"No module named", r"ImportError"],
        "root_cause": "The package is not installed in the *active* Python interpreter (often a mismatch between global Python and `.venv`).",
        "steps": [
            "Confirm which Python binary is running (`python -c \"import sys; print(sys.executable)\"`).",
            "Activate your project virtual environment (`.venv`).",
            "Install using `python -m pip install <package>` so it always targets the active interpreter.",
        ],
        "commands": ["python -c \"import sys; print(sys.executable)\"", "python -m pip list"],
    },
    {
        "id": "py_ssl",
        "name": "Python / pip: SSL Certificate Verify Failed",
        "category": "Python / Dev",
        "severity": "Medium",
        "patterns": [r"SSLError", r"CERTIFICATE_VERIFY_FAILED", r"unable to get local issuer certificate"],
        "root_cause": "Outdated `certifi` bundle, corporate proxy/firewall interception, or wrong system clock.",
        "steps": [
            "Verify your system date, time, and timezone are accurate.",
            "Upgrade `certifi` and `pip` inside your environment.",
            "If on a corporate/campus network, ask IT for the root CA certificate and set `REQUESTS_CA_BUNDLE`.",
        ],
        "commands": ["python -m pip install --upgrade certifi pip"],
    },
    {
        "id": "py_cuda_oom",
        "name": "PyTorch / ML: CUDA Out of Memory",
        "category": "Python / AI",
        "severity": "High",
        "patterns": [r"CUDA out of memory", r"OutOfMemoryError", r"torch\.cuda"],
        "root_cause": "GPU VRAM is exhausted by batch size, model precision (FP32), or retained computation graphs.",
        "steps": [
            "Reduce `batch_size` (e.g., halve it) or enable gradient accumulation.",
            "Use mixed precision (`torch.amp.autocast`) or 4-bit/8-bit quantization.",
            "Wrap inference in `with torch.no_grad():` and call `torch.cuda.empty_cache()` between runs.",
        ],
        "commands": ["nvidia-smi"],
    },
    {
        "id": "git_merge_conflict",
        "name": "Git: Merge Conflict Detected",
        "category": "Git / DevOps",
        "severity": "Medium",
        "patterns": [r"CONFLICT \(content\)", r"Merge conflict in", r"Automatic merge failed"],
        "root_cause": "Two branches modified the same lines in a file, so Git paused the merge for manual review.",
        "steps": [
            "Run `git status` to list every conflicted file.",
            "Open each file and choose/combine the code between `<<<<<<<`, `=======`, and `>>>>>>>` markers.",
            "Stage resolved files with `git add <file>` and finish with `git commit`.",
            "To safely cancel the merge entirely, run `git merge --abort`.",
        ],
        "commands": ["git status", "git diff --name-only --diff-filter=U"],
    },
    {
        "id": "git_non_ff",
        "name": "Git: Push Rejected (non-fast-forward / fetch first)",
        "category": "Git / DevOps",
        "severity": "Medium",
        "patterns": [r"non-fast-forward", r"fetch first", r"failed to push some refs", r"Updates were rejected"],
        "root_cause": "The remote branch has newer commits that your local branch does not have yet.",
        "steps": [
            "Pull remote changes cleanly with `git pull --rebase origin main`.",
            "Resolve any conflicts if prompted, then run `git push origin main`.",
            "Avoid `git push --force` on shared branches to prevent overwriting teammate commits.",
        ],
        "commands": ["git pull --rebase origin main", "git status"],
    },
    {
        "id": "git_detached_head",
        "name": "Git: Detached HEAD State",
        "category": "Git / DevOps",
        "severity": "Low",
        "patterns": [r"detached HEAD", r"HEAD is now at"],
        "root_cause": "You checked out a specific commit hash or tag instead of a named branch.",
        "steps": [
            "If you made commits you want to keep, create a new branch immediately: `git switch -c recovery-branch`.",
            "If you just want to return to `main`, run `git switch main`.",
        ],
        "commands": ["git switch -c recovery-branch", "git status"],
    },
    {
        "id": "port_in_use",
        "name": "Server Error: Port Already in Use (EADDRINUSE)",
        "category": "Networking / Dev",
        "severity": "Medium",
        "patterns": [r"EADDRINUSE", r"port is already allocated", r"address already in use", r"WinError 10048"],
        "root_cause": "Another server process or orphaned background task is still bound to that TCP port.",
        "steps": [
            "Find the PID listening on the port (replace `8501` with your port number).",
            "Terminate that process cleanly or launch your app on a different port.",
        ],
        "commands": ["Get-NetTCPConnection -LocalPort 8501 | Select-Object LocalPort, State, OwningProcess", "netstat -ano | findstr :8501"],
    },
    {
        "id": "docker_daemon",
        "name": "Docker: Cannot Connect to Docker Daemon",
        "category": "Docker / DevOps",
        "severity": "Medium",
        "patterns": [r"Cannot connect to the Docker daemon", r"dockerDaemonIsNotRunning", r"docker_engine"],
        "root_cause": "Docker Desktop or the background `dockerd` service is stopped, or your user lacks socket permission.",
        "steps": [
            "Start **Docker Desktop** and wait until the engine indicator turns green.",
            "On Linux, start the service with `sudo systemctl start docker`.",
            "Verify with `docker info`.",
        ],
        "commands": ["docker info", "docker ps"],
    },
    {
        "id": "win_update_err",
        "name": "Windows Update Error: 0x80070005 / 0x80070002",
        "category": "Windows Update",
        "severity": "High",
        "patterns": [r"0x80070005", r"0x80070002", r"0x800f081f"],
        "root_cause": "Missing permissions (0x80070005) or missing/corrupted update cache files (0x80070002).",
        "steps": [
            "Run the Windows Update Troubleshooter in Settings → System → Troubleshoot.",
            "Repair system files with `DISM` followed by `sfc /scannow`.",
            "Restart Windows Update service (`wuauserv`) and retry.",
        ],
        "commands": ["DISM /Online /Cleanup-Image /RestoreHealth", "sfc /scannow"],
    },
]


def decode_error_text(raw_text: str) -> Optional[Dict[str, Any]]:
    """Scans pasted logs, tracebacks, or stop codes for known deterministic error signatures."""
    if not raw_text or not raw_text.strip():
        return None

    for sig in ERROR_SIGNATURES:
        for pat in sig["patterns"]:
            m = re.search(pat, raw_text, flags=re.IGNORECASE)
            if m:
                return {
                    **sig,
                    "matched_token": m.group(0),
                }
    return None


# ---------------------------------------------------------------------------
# 2. Command Risk & Safety Inspector
# ---------------------------------------------------------------------------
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

SAFE_EXPLANATIONS = {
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

RISK_ORDER = {"SAFE": 0, "ADMIN": 1, "CAUTION": 2, "DANGEROUS": 3}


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


# ---------------------------------------------------------------------------
# 3. Interactive Guided Diagnostic Trees (Decision-Tree Wizard)
# ---------------------------------------------------------------------------
DIAGNOSTIC_TREES: Dict[str, Dict[str, Any]] = {
    "Wi-Fi / Internet is dead": {
        "subtitle": "Pinpoint whether the fault is your router, ISP, DNS, or Windows adapter — works 100% offline.",
        "start": "q1",
        "nodes": {
            "q1": {
                "question": "Can other devices (like your phone) load websites on the same Wi-Fi?",
                "options": [
                    ("Yes — other devices work fine", "q2_pc"),
                    ("No — nothing has internet", "q2_router"),
                ],
            },
            "q2_pc": {
                "question": "Does your Wi-Fi icon say 'Connected, no internet' or show a globe icon?",
                "options": [
                    ("Connected, no internet / globe icon", "res_dns"),
                    ("Cannot even connect / keeps disconnecting", "res_adapter"),
                ],
            },
            "q2_router": {
                "question": "Try restarting your router (unplug for 30 seconds). Did the internet return?",
                "options": [
                    ("Yes, fixed!", "res_fixed"),
                    ("No, still red/blinking light on router", "res_isp"),
                ],
            },
            "res_dns": {
                "result": True,
                "title": "Likely DNS cache or stale IP lease",
                "summary": "Your laptop connects to the router, but name resolution or DHCP lease is stuck.",
                "command": "ipconfig /flushdns; ipconfig /renew; netsh winsock reset",
                "extra": "After running this as Administrator, reboot your laptop. If it still fails, set DNS manually to `1.1.1.1` / `8.8.8.8`.",
            },
            "res_adapter": {
                "result": True,
                "title": "Windows Wi-Fi adapter / driver glitch",
                "summary": "The local wireless driver or saved profile is rejecting the handshake.",
                "command": "netsh wlan show interfaces",
                "extra": "Go to Settings → Network & internet → Wi-Fi → Manage known networks → **Forget** your network and reconnect. If needed, run Network Reset.",
            },
            "res_isp": {
                "result": True,
                "title": "ISP outage or fiber/line fault",
                "summary": "Because no device on the network works after a power cycle, the issue is outside your PC.",
                "command": "ping -n 4 1.1.1.1",
                "extra": "Check your router WAN/LOS light and contact your ISP with your account ID or check outage status on mobile data.",
            },
            "res_fixed": {
                "result": True,
                "title": "Router buffer cleared — issue resolved!",
                "summary": "A power cycle cleared stale routing tables inside the router.",
                "command": "",
                "extra": "If this happens weekly, check for a router firmware update or place the router in a well-ventilated spot.",
            },
        },
    },
    "100% Disk Usage / PC freezing": {
        "subtitle": "Identify why Windows 10/11 slows to a crawl and fix it safely.",
        "start": "q1",
        "nodes": {
            "q1": {
                "question": "Open Task Manager (Ctrl+Shift+Esc). Which process is spiking Disk or CPU?",
                "options": [
                    ("System / Registry / Service Host: SysMain", "res_sysmain"),
                    ("Antimalware Service Executable", "res_defender"),
                    ("Not sure — just freezing constantly", "res_health"),
                ],
            },
            "res_sysmain": {
                "result": True,
                "title": "Disable SysMain (SuperFetch) cache loop",
                "summary": "SysMain frequently causes 100% disk thrashing on HDDs and older SATA SSDs.",
                "command": "Stop-Service SysMain -Force; Set-Service SysMain -StartupType Disabled",
                "extra": "Run PowerShell as Administrator. Restart your PC and monitor Task Manager for 5 minutes.",
            },
            "res_defender": {
                "result": True,
                "title": "Defender background scan or update loop",
                "summary": "Windows Defender may be scanning large archives, `node_modules`, or `.venv` folders continuously.",
                "command": "Start-MpScan -ScanType QuickScan",
                "extra": "Finish any pending scan, then consider excluding safe dev folders like your local code workspace in Windows Security → Virus & threat protection → Exclusions.",
            },
            "res_health": {
                "result": True,
                "title": "Check physical drive health & system files",
                "summary": "Persistent unexplained freezes with 100% disk usage can signal a failing SSD/HDD.",
                "command": "Get-PhysicalDisk | Select-Object FriendlyName, HealthStatus, OperationalStatus",
                "extra": "Back up critical files immediately! Then run `sfc /scannow` and check S.M.A.R.T. health with CrystalDiskInfo.",
            },
        },
    },
    "Laptop won't turn on / not charging": {
        "subtitle": "Step-by-step power isolation before paying for a repair shop.",
        "start": "q1",
        "nodes": {
            "q1": {
                "question": "When you plug in the charger, does the charging LED light turn on?",
                "options": [
                    ("No light at all", "res_charger"),
                    ("Light turns on, but screen stays black", "res_ec_reset"),
                    ("Turns on, shows 'Plugged in, not charging'", "res_battery_report"),
                ],
            },
            "res_charger": {
                "result": True,
                "title": "Isolate wall outlet, cable & charger brick",
                "summary": "No LED means power isn't reaching the motherboard charging circuit.",
                "command": "",
                "extra": "Test a different wall outlet (skip surge protectors), inspect the USB-C/barrel port for lint, and try a known-working charger of the same wattage.",
            },
            "res_ec_reset": {
                "result": True,
                "title": "Perform an EC / Hard Power Drain + Graphics Reset",
                "summary": "Static charge or a stuck sleep state can hold the screen completely black.",
                "command": "",
                "extra": "Unplug charger & all USB devices → hold Power button for **25–30 seconds** → plug charger back in and press Power once. If keyboard lights up but screen is black, press **Win + Ctrl + Shift + B**.",
            },
            "res_battery_report": {
                "result": True,
                "title": "Run a Battery Health Report & check conservation mode",
                "summary": "Many laptops cap charging at 60–80% when Battery Conservation Mode is enabled — or the battery has degraded.",
                "command": "powercfg /batteryreport /output $env:USERPROFILE\\Desktop\\battery_report.html",
                "extra": "Compare *Design Capacity* vs *Full Charge Capacity*. If Full Charge is under 50%, battery replacement is recommended.",
            },
        },
    },
    "Random BSOD / System crashes": {
        "subtitle": "Narrow down software vs. driver vs. hardware crashes in 30 seconds.",
        "start": "q1",
        "nodes": {
            "q1": {
                "question": "When does the crash usually happen?",
                "options": [
                    ("Right after waking from sleep", "res_sleep"),
                    ("During heavy gaming or rendering", "res_thermals"),
                    ("Randomly anytime (even idle)", "res_ram_sfc"),
                ],
            },
            "res_sleep": {
                "result": True,
                "title": "Likely Modern Standby / power-state driver bug",
                "summary": "GPU, Wi-Fi, or chipset drivers often time out during Windows 11 wake transitions.",
                "command": "powercfg /lastwake",
                "extra": "Update chipset & GPU drivers and turn off Fast Startup. Check if disabling PCIe Link State Power Management helps.",
            },
            "res_thermals": {
                "result": True,
                "title": "Check GPU driver, temps & PSU/power delivery",
                "summary": "Crashes under load point to overheating, VRAM instability, or outdated GPU drivers.",
                "command": "nvidia-smi",
                "extra": "Monitor CPU/GPU temps (keep under 90°C), remove any GPU/CPU overclock, and clean-install the latest graphics driver.",
            },
            "res_ram_sfc": {
                "result": True,
                "title": "Test RAM stability & repair core Windows files",
                "summary": "Idle/random BSODs strongly correlate with faulty RAM, unstable XMP profiles, or corrupted DLLs.",
                "command": "sfc /scannow; mdsched.exe",
                "extra": "Disable XMP/EXPO temporarily in BIOS and paste your exact Stop Code into TechAssist's **Log Decoder** tab!",
            },
        },
    },
}
