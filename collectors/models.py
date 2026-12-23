"""Typed dataclasses for read-only Windows system collectors."""

from dataclasses import asdict, dataclass, field
from typing import Any, Dict, Generic, List, Optional, TypeVar

T = TypeVar("T")


@dataclass(frozen=True)
class CollectorResult(Generic[T]):
    """Envelope returned by every collector; never raises on unavailable data."""

    name: str
    status: str  # "ok" | "unavailable" | "error"
    data: Optional[T] = None
    reason: Optional[str] = None
    read_only: bool = True

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class BugCheckEvent:
    timestamp: str
    event_id: int
    bugcheck_code: str
    parameters: List[str] = field(default_factory=list)
    dump_path: Optional[str] = None
    message: str = ""


@dataclass(frozen=True)
class NetworkAdapterInfo:
    name: str
    ipv4: Optional[str] = None
    subnet_mask: Optional[str] = None
    default_gateway: Optional[str] = None
    dns_servers: List[str] = field(default_factory=list)
    dhcp_enabled: Optional[bool] = None
    media_state: str = "unknown"


@dataclass(frozen=True)
class NetworkSnapshot:
    hostname: Optional[str] = None
    adapters: List[NetworkAdapterInfo] = field(default_factory=list)


@dataclass(frozen=True)
class DiskInfo:
    friendly_name: str
    media_type: str = "Unknown"
    bus_type: str = "Unknown"
    health_status: str = "Unknown"
    operational_status: str = "Unknown"
    size_gb: Optional[float] = None
    smart_temperature_c: Optional[int] = None
    wear_pct: Optional[int] = None


@dataclass(frozen=True)
class BatteryReport:
    design_capacity_mwh: Optional[int] = None
    full_charge_capacity_mwh: Optional[int] = None
    cycle_count: Optional[int] = None
    health_pct: Optional[float] = None
    status: str = "unknown"


@dataclass(frozen=True)
class InstalledUpdate:
    hotfix_id: str
    description: str = ""
    installed_on: Optional[str] = None


@dataclass(frozen=True)
class DriverInstall:
    device_name: str
    provider: str = ""
    version: str = ""
    driver_date: Optional[str] = None
    inf_name: str = ""


@dataclass(frozen=True)
class SystemSnapshot:
    platform: str
    collected_at: str
    bugchecks: CollectorResult[List[BugCheckEvent]]
    network: CollectorResult[NetworkSnapshot]
    disks: CollectorResult[List[DiskInfo]]
    battery: CollectorResult[BatteryReport]
    updates: CollectorResult[List[InstalledUpdate]]
    drivers: CollectorResult[List[DriverInstall]]

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
