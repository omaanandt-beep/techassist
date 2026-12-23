"""Strictly read-only Windows diagnostic collectors."""

from collectors.models import (
    BatteryReport,
    BugCheckEvent,
    CollectorResult,
    DiskInfo,
    DriverInstall,
    InstalledUpdate,
    NetworkAdapterInfo,
    NetworkSnapshot,
    SystemSnapshot,
)
from collectors.windows import (
    collect_battery_report,
    collect_bugcheck_events,
    collect_disks,
    collect_network_snapshot,
    collect_recent_drivers,
    collect_recent_updates,
    collect_system_snapshot,
)

__all__ = [
    "BatteryReport",
    "BugCheckEvent",
    "CollectorResult",
    "DiskInfo",
    "DriverInstall",
    "InstalledUpdate",
    "NetworkAdapterInfo",
    "NetworkSnapshot",
    "SystemSnapshot",
    "collect_battery_report",
    "collect_bugcheck_events",
    "collect_disks",
    "collect_network_snapshot",
    "collect_recent_drivers",
    "collect_recent_updates",
    "collect_system_snapshot",
]
