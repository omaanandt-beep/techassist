"""
Strictly READ-ONLY Windows diagnostic collectors.
Never modifies registry, services, files, or system configuration.
Returns graceful `status="unavailable"` on non-Windows hosts, timeouts, or permission errors.
"""

import os
import platform
import subprocess
import tempfile
from datetime import datetime, timezone
from typing import Callable, List, Optional, TypeVar

from collectors.models import (
    BatteryReport,
    BugCheckEvent,
    CollectorResult,
    DiskInfo,
    DriverInstall,
    InstalledUpdate,
    NetworkSnapshot,
    SystemSnapshot,
)
from collectors.parsers import (
    parse_battery_xml,
    parse_bugcheck_json,
    parse_disks_json,
    parse_drivers_json,
    parse_ipconfig,
    parse_updates_json,
)

T = TypeVar("T")
_DEFAULT_TIMEOUT = 8


def _is_windows() -> bool:
    return platform.system().lower() == "windows"


def _run_readonly_cmd(args: List[str], timeout: int = _DEFAULT_TIMEOUT) -> Optional[str]:
    """Executes a fixed read-only command list (never shell=True)."""
    if not _is_windows():
        return None
    proc = subprocess.run(
        args,
        capture_output=True,
        text=True,
        timeout=timeout,
        check=False,
        encoding="utf-8",
        errors="replace",
    )
    if proc.returncode != 0 and not proc.stdout.strip():
        return None
    return proc.stdout


def _safe_collect(name: str, fn: Callable[[], T]) -> CollectorResult[T]:
    if not _is_windows():
        return CollectorResult(name=name, status="unavailable", data=None, reason="Non-Windows host")
    try:
        data = fn()
        return CollectorResult(name=name, status="ok", data=data, reason=None)
    except subprocess.TimeoutExpired:
        return CollectorResult(name=name, status="unavailable", data=None, reason="Timed out")
    except PermissionError:
        return CollectorResult(name=name, status="unavailable", data=None, reason="Insufficient permissions")
    except FileNotFoundError as exc:
        return CollectorResult(name=name, status="unavailable", data=None, reason=str(exc))
    except Exception as exc:
        return CollectorResult(name=name, status="error", data=None, reason=f"{type(exc).__name__}: {exc}")


def collect_bugcheck_events(max_events: int = 10) -> CollectorResult[List[BugCheckEvent]]:
    """Reads recent Windows Event ID 1001 BugCheck records (read-only)."""
    ps_cmd = (
        f"Get-WinEvent -FilterHashtable @{{LogName='System'; Id=1001}} -MaxEvents {int(max_events)} "
        "-ErrorAction SilentlyContinue | "
        "Select-Object @{N='TimeCreated';E={$_.TimeCreated.ToString('o')}}, Id, Message | "
        "ConvertTo-Json -Depth 3"
    )

    def _run() -> List[BugCheckEvent]:
        out = _run_readonly_cmd(["powershell", "-NoProfile", "-Command", ps_cmd])
        return parse_bugcheck_json(out or "")

    return _safe_collect("bugchecks", _run)


def collect_network_snapshot() -> CollectorResult[NetworkSnapshot]:
    """Reads `ipconfig /all` (adapters, IPv4, DNS, default gateway) read-only."""

    def _run() -> NetworkSnapshot:
        out = _run_readonly_cmd(["ipconfig", "/all"])
        if not out:
            raise FileNotFoundError("ipconfig returned no output")
        return parse_ipconfig(out)

    return _safe_collect("network", _run)


def collect_disks() -> CollectorResult[List[DiskInfo]]:
    """Reads physical disk inventory, health status, and SMART counters where available."""
    ps_cmd = (
        "Get-PhysicalDisk -ErrorAction SilentlyContinue | ForEach-Object { "
        "$rel = $_ | Get-StorageReliabilityCounter -ErrorAction SilentlyContinue; "
        "[PSCustomObject]@{ FriendlyName=$_.FriendlyName; MediaType=$_.MediaType; "
        "BusType=$_.BusType; HealthStatus=$_.HealthStatus; OperationalStatus=$_.OperationalStatus; "
        "Size=$_.Size; Temperature=$rel.Temperature; Wear=$rel.Wear } } | ConvertTo-Json -Depth 3"
    )

    def _run() -> List[DiskInfo]:
        out = _run_readonly_cmd(["powershell", "-NoProfile", "-Command", ps_cmd])
        return parse_disks_json(out or "")

    return _safe_collect("disks", _run)


def collect_battery_report() -> CollectorResult[BatteryReport]:
    """Reads battery wear/cycle data via read-only WMI or temporary XML powercfg report."""

    def _run() -> BatteryReport:
        with tempfile.TemporaryDirectory() as td:
            xml_path = os.path.join(td, "battery.xml")
            _run_readonly_cmd(["powercfg", "/batteryreport", "/xml", "/output", xml_path], timeout=12)
            if not os.path.exists(xml_path):
                raise FileNotFoundError("No battery report generated (desktop or unsupported hardware)")
            with open(xml_path, "r", encoding="utf-8", errors="replace") as f:
                return parse_battery_xml(f.read())

    return _safe_collect("battery", _run)


def collect_recent_updates(max_items: int = 15) -> CollectorResult[List[InstalledUpdate]]:
    """Reads recent Windows HotFix / cumulative updates (read-only)."""
    ps_cmd = (
        f"Get-HotFix -ErrorAction SilentlyContinue | Sort-Object InstalledOn -Descending | "
        f"Select-Object -First {int(max_items)} HotFixID, Description, "
        "@{N='InstalledOn';E={if($_.InstalledOn){$_.InstalledOn.ToString('yyyy-MM-dd')}else{''}}} | "
        "ConvertTo-Json -Depth 2"
    )

    def _run() -> List[InstalledUpdate]:
        out = _run_readonly_cmd(["powershell", "-NoProfile", "-Command", ps_cmd])
        return parse_updates_json(out or "")

    return _safe_collect("updates", _run)


def collect_recent_drivers(max_items: int = 20) -> CollectorResult[List[DriverInstall]]:
    """Reads recently updated signed PnP drivers (read-only)."""
    ps_cmd = (
        "Get-CimInstance Win32_PnPSignedDriver -ErrorAction SilentlyContinue | "
        "Where-Object { $_.DeviceName -and $_.DriverDate } | "
        "Sort-Object DriverDate -Descending | "
        f"Select-Object -First {int(max_items)} DeviceName, Manufacturer, DriverVersion, "
        "@{N='DriverDate';E={$_.DriverDate.ToString('yyyy-MM-dd')}}, InfName | "
        "ConvertTo-Json -Depth 2"
    )

    def _run() -> List[DriverInstall]:
        out = _run_readonly_cmd(["powershell", "-NoProfile", "-Command", ps_cmd], timeout=12)
        return parse_drivers_json(out or "")

    return _safe_collect("drivers", _run)


def collect_system_snapshot() -> SystemSnapshot:
    """Runs all strictly read-only collectors and returns a single typed SystemSnapshot."""
    return SystemSnapshot(
        platform=f"{platform.system()} {platform.release()}",
        collected_at=datetime.now(timezone.utc).isoformat(),
        bugchecks=collect_bugcheck_events(),
        network=collect_network_snapshot(),
        disks=collect_disks(),
        battery=collect_battery_report(),
        updates=collect_recent_updates(),
        drivers=collect_recent_drivers(),
    )
