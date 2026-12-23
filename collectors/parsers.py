"""Pure, fixture-testable parsers for read-only Windows collector outputs."""

import json
import re
import xml.etree.ElementTree as ET
from typing import Any, Dict, List, Optional

from collectors.models import (
    BatteryReport,
    BugCheckEvent,
    DiskInfo,
    DriverInstall,
    InstalledUpdate,
    NetworkAdapterInfo,
    NetworkSnapshot,
)


def _as_list(raw: Any) -> List[Dict[str, Any]]:
    if raw is None:
        return []
    if isinstance(raw, dict):
        return [raw]
    if isinstance(raw, list):
        return [x for x in raw if isinstance(x, dict)]
    return []


def parse_bugcheck_json(raw_json: str) -> List[BugCheckEvent]:
    """Parses Event ID 1001 BugCheck records from PowerShell ConvertTo-Json output."""
    if not raw_json or not raw_json.strip():
        return []
    items = _as_list(json.loads(raw_json))
    events: List[BugCheckEvent] = []
    for item in items:
        msg = str(item.get("Message") or "")
        code_match = re.search(r"0x[0-9a-fA-F]{8}", msg)
        code = code_match.group(0).lower() if code_match else "unknown"
        params = re.findall(r"0x[0-9a-fA-F]{8,16}", msg)[1:5]
        dump_match = re.search(r"([A-Za-z]:\\[^\r\n\"]+\.dmp)", msg, flags=re.IGNORECASE)
        events.append(
            BugCheckEvent(
                timestamp=str(item.get("TimeCreated") or ""),
                event_id=int(item.get("Id") or 1001),
                bugcheck_code=code,
                parameters=params,
                dump_path=dump_match.group(1) if dump_match else None,
                message=msg.strip(),
            )
        )
    return events


def parse_ipconfig(raw_text: str) -> NetworkSnapshot:
    """Parses `ipconfig /all` text output into structured adapters, DNS, and gateways."""
    if not raw_text or not raw_text.strip():
        return NetworkSnapshot(hostname=None, adapters=[])

    hostname = None
    m_host = re.search(r"Host Name[\s.]*:\s*(.+)", raw_text, flags=re.IGNORECASE)
    if m_host:
        hostname = m_host.group(1).strip()

    adapters: List[NetworkAdapterInfo] = []
    current: Optional[Dict[str, Any]] = None
    reading_dns = False

    for line in raw_text.splitlines():
        if not line.strip():
            reading_dns = False
            continue

        # New adapter header (not indented)
        if not line.startswith(" ") and line.rstrip().endswith(":") and "Windows IP Configuration" not in line:
            if current:
                adapters.append(NetworkAdapterInfo(**current))
            name = line.strip().rstrip(":")
            current = {
                "name": name,
                "ipv4": None,
                "subnet_mask": None,
                "default_gateway": None,
                "dns_servers": [],
                "dhcp_enabled": None,
                "media_state": "connected",
            }
            reading_dns = False
            continue

        if current is None:
            continue

        stripped = line.strip()
        if reading_dns and re.match(r"^\d+\.\d+\.\d+\.\d+$", stripped):
            current["dns_servers"].append(stripped)
            continue
        elif reading_dns and ":" in stripped:
            reading_dns = False

        if re.match(r"Media State[\s.]*:", stripped, flags=re.IGNORECASE):
            current["media_state"] = stripped.split(":", 1)[1].strip().lower()
        elif re.match(r"IPv4 Address[\s.]*:", stripped, flags=re.IGNORECASE):
            val = stripped.split(":", 1)[1].strip()
            current["ipv4"] = re.sub(r"\(.*?\)", "", val).strip()
        elif re.match(r"Subnet Mask[\s.]*:", stripped, flags=re.IGNORECASE):
            current["subnet_mask"] = stripped.split(":", 1)[1].strip()
        elif re.match(r"Default Gateway[\s.]*:", stripped, flags=re.IGNORECASE):
            val = stripped.split(":", 1)[1].strip()
            if val:
                current["default_gateway"] = val
        elif re.match(r"DHCP Enabled[\s.]*:", stripped, flags=re.IGNORECASE):
            val = stripped.split(":", 1)[1].strip().lower()
            current["dhcp_enabled"] = val.startswith("yes")
        elif re.match(r"DNS Servers[\s.]*:", stripped, flags=re.IGNORECASE):
            val = stripped.split(":", 1)[1].strip()
            if re.match(r"^\d+\.\d+\.\d+\.\d+$", val):
                current["dns_servers"].append(val)
            reading_dns = True

    if current:
        adapters.append(NetworkAdapterInfo(**current))

    return NetworkSnapshot(hostname=hostname, adapters=adapters)


def parse_disks_json(raw_json: str) -> List[DiskInfo]:
    """Parses Get-PhysicalDisk + SMART reliability counters JSON."""
    if not raw_json or not raw_json.strip():
        return []
    disks: List[DiskInfo] = []
    for item in _as_list(json.loads(raw_json)):
        raw_size = item.get("Size")
        size_gb = round(float(raw_size) / (1024 ** 3), 1) if raw_size else None
        temp = item.get("Temperature")
        wear = item.get("Wear")
        disks.append(
            DiskInfo(
                friendly_name=str(item.get("FriendlyName") or "Unknown Disk"),
                media_type=str(item.get("MediaType") or "Unknown"),
                bus_type=str(item.get("BusType") or "Unknown"),
                health_status=str(item.get("HealthStatus") or "Unknown"),
                operational_status=str(item.get("OperationalStatus") or "Unknown"),
                size_gb=size_gb,
                smart_temperature_c=int(temp) if temp is not None else None,
                wear_pct=int(wear) if wear is not None else None,
            )
        )
    return disks


def parse_battery_xml(raw_xml: str) -> BatteryReport:
    """Parses `powercfg /batteryreport /xml` output safely (no external entities)."""
    if not raw_xml or not raw_xml.strip():
        return BatteryReport(status="unavailable")
    root = ET.fromstring(raw_xml)
    ns = ""
    if root.tag.startswith("{"):
        ns = root.tag.split("}")[0] + "}"

    def _find_int(tag: str) -> Optional[int]:
        el = root.find(f".//{ns}{tag}")
        if el is None or not (el.text or "").strip():
            return None
        try:
            return int(float(el.text.strip()))
        except ValueError:
            return None

    design = _find_int("DesignCapacity")
    full = _find_int("FullChargeCapacity")
    cycles = _find_int("CycleCount")
    health = round(full / design * 100.0, 1) if (design and full and design > 0) else None
    status = "ok" if (design is not None or full is not None) else "unavailable"
    return BatteryReport(
        design_capacity_mwh=design,
        full_charge_capacity_mwh=full,
        cycle_count=cycles,
        health_pct=health,
        status=status,
    )


def parse_updates_json(raw_json: str) -> List[InstalledUpdate]:
    if not raw_json or not raw_json.strip():
        return []
    return [
        InstalledUpdate(
            hotfix_id=str(item.get("HotFixID") or "Unknown"),
            description=str(item.get("Description") or ""),
            installed_on=str(item.get("InstalledOn")) if item.get("InstalledOn") else None,
        )
        for item in _as_list(json.loads(raw_json))
    ]


def parse_drivers_json(raw_json: str) -> List[DriverInstall]:
    if not raw_json or not raw_json.strip():
        return []
    return [
        DriverInstall(
            device_name=str(item.get("DeviceName") or "Unknown Device"),
            provider=str(item.get("Manufacturer") or ""),
            version=str(item.get("DriverVersion") or ""),
            driver_date=str(item.get("DriverDate")) if item.get("DriverDate") else None,
            inf_name=str(item.get("InfName") or ""),
        )
        for item in _as_list(json.loads(raw_json))
    ]
