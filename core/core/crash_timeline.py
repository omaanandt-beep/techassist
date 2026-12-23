"""
Crash Time Machine (`core/crash_timeline.py`).
- Builds a 10-minute pre-BugCheck timeline from Event Log records.
- Provides a minimal, read-only Windows minidump header parser strictly limited
  to extracting the **bugcheck code** and **module list** (never reads arbitrary memory).
"""

import os
import struct
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

MDMP_SIGNATURE = b"MDMP"
PAGEDU64_SIGNATURE = b"PAGEDU64"
STREAM_TYPE_MODULE_LIST = 4


def _parse_iso(ts: str) -> Optional[datetime]:
    if not ts:
        return None
    val = ts.strip()
    if val.endswith("Z"):
        val = val[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(val)
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def build_pre_bugcheck_timeline(
    events: List[Dict[str, Any]],
    bugcheck_timestamp: str,
    window_minutes: int = 10,
) -> Dict[str, Any]:
    """
    Filters Event Log dicts to `[bugcheck_time - window_minutes, bugcheck_time]`
    and returns them ordered chronologically with severity summary.
    """
    crash_dt = _parse_iso(bugcheck_timestamp)
    if crash_dt is None:
        return {
            "status": "error",
            "reason": "Invalid bugcheck_timestamp (expected ISO-8601)",
            "window_minutes": window_minutes,
            "bugcheck_timestamp": bugcheck_timestamp,
            "event_count": 0,
            "timeline": [],
        }

    window_start = crash_dt - timedelta(minutes=window_minutes)
    filtered: List[Dict[str, Any]] = []

    for ev in events or []:
        ev_dt = _parse_iso(str(ev.get("timestamp") or ev.get("TimeCreated") or ""))
        if ev_dt is None:
            continue
        if window_start <= ev_dt <= crash_dt:
            offset_sec = round((ev_dt - crash_dt).total_seconds(), 1)
            filtered.append(
                {
                    "timestamp": ev_dt.isoformat(),
                    "seconds_before_crash": offset_sec,
                    "event_id": ev.get("event_id") or ev.get("Id"),
                    "source": str(ev.get("source") or ev.get("ProviderName") or "System"),
                    "level": str(ev.get("level") or ev.get("LevelDisplayName") or "Information"),
                    "message": str(ev.get("message") or ev.get("Message") or "").strip(),
                }
            )

    filtered.sort(key=lambda item: item["seconds_before_crash"])
    return {
        "status": "ok",
        "window_minutes": window_minutes,
        "window_start": window_start.isoformat(),
        "bugcheck_timestamp": crash_dt.isoformat(),
        "event_count": len(filtered),
        "timeline": filtered,
    }


def parse_minidump_bytes(data: bytes) -> Dict[str, Any]:
    """
    Minimal read-only Windows minidump parser strictly limited to:
      - `bugcheck_code` (hex string when present)
      - `modules` (list of module names from MDMP ModuleListStream, type 4)
    Does NOT parse stacks, heaps, or user memory contents.
    """
    if not data or len(data) < 32:
        return {"status": "unavailable", "format": "unknown", "bugcheck_code": None, "modules": [], "reason": "Buffer too small"}

    # Case 1: Full Windows Kernel Dump header (`PAGEDU64` signature)
    if data[:8] == PAGEDU64_SIGNATURE:
        if len(data) < 0x40:
            return {"status": "unavailable", "format": "PAGEDU64", "bugcheck_code": None, "modules": [], "reason": "Truncated header"}
        bugcheck_code = struct.unpack_from("<I", data, 0x38)[0]
        return {
            "status": "ok",
            "format": "PAGEDU64",
            "bugcheck_code": f"0x{bugcheck_code:08x}",
            "modules": [],
        }

    # Case 2: Windows Minidump (`MDMP` format — extracts bugcheck code if Exception/Stream 0x06 or custom + ModuleListStream 4)
    if data[:4] == MDMP_SIGNATURE:
        _, _, num_streams, stream_dir_rva = struct.unpack_from("<HHII", data, 4)
        modules: List[str] = []
        bugcheck_code: Optional[str] = None

        for i in range(min(num_streams, 64)):
            entry_off = stream_dir_rva + i * 12
            if entry_off + 12 > len(data):
                break
            stream_type, data_size, rva = struct.unpack_from("<III", data, entry_off)

            if stream_type == STREAM_TYPE_MODULE_LIST and rva + 4 <= len(data):
                mod_count = struct.unpack_from("<I", data, rva)[0]
                for m_idx in range(min(mod_count, 512)):
                    # MINIDUMP_MODULE is 108 bytes; ModuleNameRva is at offset 20
                    m_off = rva + 4 + m_idx * 108
                    if m_off + 24 > len(data):
                        break
                    name_rva = struct.unpack_from("<I", data, m_off + 20)[0]
                    if name_rva + 4 <= len(data):
                        str_len = struct.unpack_from("<I", data, name_rva)[0]
                        if str_len > 0 and name_rva + 4 + str_len <= len(data) and str_len < 1024:
                            raw_name = data[name_rva + 4 : name_rva + 4 + str_len]
                            mod_name = raw_name.decode("utf-16le", errors="ignore").rstrip("\x00")
                            if mod_name:
                                modules.append(mod_name)
            elif stream_type == 6 and data_size >= 16 and rva + 88 <= len(data):
                # MINIDUMP_EXCEPTION_STREAM: ExceptionCode at offset 8 of ExceptionRecord (stream offset 8)
                exc_code = struct.unpack_from("<I", data, rva + 8)[0]
                if exc_code:
                    bugcheck_code = f"0x{exc_code:08x}"

        return {
            "status": "ok",
            "format": "MDMP",
            "bugcheck_code": bugcheck_code,
            "modules": modules,
        }

    return {
        "status": "unavailable",
        "format": "unknown",
        "bugcheck_code": None,
        "modules": [],
        "reason": "Unrecognized dump signature (expected MDMP or PAGEDU64)",
    }


def parse_minidump_file(path: str) -> Dict[str, Any]:
    """Safely reads a minidump file from disk (read-only) and extracts bugcheck code + module list."""
    if not path or not os.path.isfile(path):
        return {"status": "unavailable", "format": "unknown", "bugcheck_code": None, "modules": [], "reason": "File not found"}
    try:
        with open(path, "rb") as f:
            # Cap read at 16 MB for safety
            data = f.read(16 * 1024 * 1024)
        return parse_minidump_bytes(data)
    except PermissionError:
        return {"status": "unavailable", "format": "unknown", "bugcheck_code": None, "modules": [], "reason": "Insufficient permissions"}
    except Exception as exc:
        return {"status": "error", "format": "unknown", "bugcheck_code": None, "modules": [], "reason": f"{type(exc).__name__}: {exc}"}
