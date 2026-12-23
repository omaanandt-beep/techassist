"""Deterministic Error Log, Stop Code, and Traceback Decoder."""

import re
from typing import Any, Dict, List, Optional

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
        "commands": [
            "Get-NetTCPConnection -LocalPort 8501 | Select-Object LocalPort, State, OwningProcess",
            "netstat -ano | findstr :8501",
        ],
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
