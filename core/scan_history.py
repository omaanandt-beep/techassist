"""Scan history persistence & diffing under `~/.techassist/scans`."""

import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

DEFAULT_SCANS_DIR = os.path.join(os.path.expanduser("~"), ".techassist", "scans")


def save_scan(snapshot_dict: Dict[str, Any], scans_dir: str = DEFAULT_SCANS_DIR) -> str:
    """Writes a scan snapshot as a timestamped JSON file and returns its path."""
    os.makedirs(scans_dir, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S_%fZ")
    out_path = os.path.join(scans_dir, f"scan_{ts}.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(snapshot_dict, f, indent=2)
    return out_path


def list_scans(scans_dir: str = DEFAULT_SCANS_DIR) -> List[str]:
    if not os.path.isdir(scans_dir):
        return []
    files = [
        os.path.join(scans_dir, fn)
        for fn in os.listdir(scans_dir)
        if fn.startswith("scan_") and fn.endswith(".json")
    ]
    return sorted(files)


def load_scan(path: str) -> Dict[str, Any]:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def diff_scans(previous: Dict[str, Any], current: Dict[str, Any]) -> Dict[str, Any]:
    """Reports new/changed BugChecks, drivers, updates, and disk health/size between two scans."""
    prev_bc = {(b.get("timestamp"), b.get("bugcheck_code")) for b in ((previous.get("bugchecks") or {}).get("data") or [])}
    curr_bc_list = (current.get("bugchecks") or {}).get("data") or []
    new_bugchecks = [b for b in curr_bc_list if (b.get("timestamp"), b.get("bugcheck_code")) not in prev_bc]

    prev_upd = {u.get("hotfix_id") for u in ((previous.get("updates") or {}).get("data") or [])}
    curr_upd_list = (current.get("updates") or {}).get("data") or []
    new_updates = [u for u in curr_upd_list if u.get("hotfix_id") not in prev_upd]

    prev_drv = {(d.get("device_name"), d.get("version")) for d in ((previous.get("drivers") or {}).get("data") or [])}
    curr_drv_list = (current.get("drivers") or {}).get("data") or []
    new_drivers = [d for d in curr_drv_list if (d.get("device_name"), d.get("version")) not in prev_drv]

    prev_disks = {d.get("friendly_name"): d for d in ((previous.get("disks") or {}).get("data") or [])}
    curr_disks = {d.get("friendly_name"): d for d in ((current.get("disks") or {}).get("data") or [])}
    disk_changes: List[Dict[str, Any]] = []
    for name, cd in curr_disks.items():
        pd = prev_disks.get(name)
        if not pd:
            disk_changes.append({"disk": name, "change": "added", "health": cd.get("health_status")})
        else:
            diffs = {}
            for field in ("health_status", "operational_status", "wear_pct", "size_gb"):
                if pd.get(field) != cd.get(field):
                    diffs[field] = {"from": pd.get(field), "to": cd.get(field)}
            if diffs:
                disk_changes.append({"disk": name, "change": "modified", "fields": diffs})
    for name in prev_disks:
        if name not in curr_disks:
            disk_changes.append({"disk": name, "change": "removed"})

    return {
        "previous_collected_at": previous.get("collected_at"),
        "current_collected_at": current.get("collected_at"),
        "new_bugchecks": new_bugchecks,
        "new_updates": new_updates,
        "new_drivers": new_drivers,
        "disk_changes": disk_changes,
        "has_changes": bool(new_bugchecks or new_updates or new_drivers or disk_changes),
    }


def latest_diff(current_snapshot: Dict[str, Any], scans_dir: str = DEFAULT_SCANS_DIR) -> Optional[Dict[str, Any]]:
    existing = list_scans(scans_dir)
    if not existing:
        return None
    prev = load_scan(existing[-1])
    return diff_scans(prev, current_snapshot)
