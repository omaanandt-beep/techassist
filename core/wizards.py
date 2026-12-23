"""Interactive Guided Diagnostic Decision Trees."""

from typing import Any, Dict

DIAGNOSTIC_TREES: Dict[str, Dict[str, Any]] = {
    "Wi-Fi / Internet is dead": {
        "subtitle": "Pinpoint whether the fault is your router, ISP, DNS, or Windows adapter — works locally.",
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
