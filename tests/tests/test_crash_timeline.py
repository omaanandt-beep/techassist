"""Tests for Crash Time Machine 10-minute timeline and minimal minidump parser."""

import struct

from core.crash_timeline import build_pre_bugcheck_timeline, parse_minidump_bytes


def test_pre_bugcheck_10_minute_timeline():
    events = [
        {"timestamp": "2026-12-23T11:45:00+00:00", "event_id": 10, "source": "Old", "message": "outside window"},
        {"timestamp": "2026-12-23T11:55:00+00:00", "event_id": 41, "source": "Kernel-Power", "message": "power glitch"},
        {"timestamp": "2026-12-23T11:59:30+00:00", "event_id": 18, "source": "WHEA", "message": "hardware warning"},
        {"timestamp": "2026-12-23T12:00:00+00:00", "event_id": 1001, "source": "BugCheck", "message": "0x0000001a"},
    ]
    tl = build_pre_bugcheck_timeline(events, "2026-12-23T12:00:00+00:00", window_minutes=10)
    assert tl["status"] == "ok"
    assert tl["event_count"] == 3
    assert tl["timeline"][0]["source"] == "Kernel-Power"
    assert tl["timeline"][0]["seconds_before_crash"] == -300.0
    assert tl["timeline"][-1]["source"] == "BugCheck"


def test_parse_pagedu64_header():
    buf = bytearray(0x60)
    buf[:8] = b"PAGEDU64"
    struct.pack_into("<I", buf, 0x38, 0x0000001A)
    res = parse_minidump_bytes(bytes(buf))
    assert res["status"] == "ok"
    assert res["format"] == "PAGEDU64"
    assert res["bugcheck_code"] == "0x0000001a"


def test_parse_mdmp_module_list():
    # Minimal synthetic MDMP with 1 ModuleListStream (type 4) containing 1 module name
    mod_name = "nvlddmkm.sys".encode("utf-16le")
    name_rva = 200
    stream_dir_rva = 32
    mod_stream_rva = 64

    buf = bytearray(300)
    buf[:4] = b"MDMP"
    struct.pack_into("<HHII", buf, 4, 0xA793, 0, 1, stream_dir_rva)
    # Stream directory entry: type=4, size=112, rva=64
    struct.pack_into("<III", buf, stream_dir_rva, 4, 112, mod_stream_rva)
    # ModuleListStream: count=1, then 108-byte module entry with name_rva at offset 20
    struct.pack_into("<I", buf, mod_stream_rva, 1)
    struct.pack_into("<I", buf, mod_stream_rva + 4 + 20, name_rva)
    # UTF-16LE string length + bytes
    struct.pack_into("<I", buf, name_rva, len(mod_name))
    buf[name_rva + 4 : name_rva + 4 + len(mod_name)] = mod_name

    res = parse_minidump_bytes(bytes(buf))
    assert res["status"] == "ok"
    assert res["format"] == "MDMP"
    assert res["modules"] == ["nvlddmkm.sys"]


def test_parse_invalid_dump():
    res = parse_minidump_bytes(b"NOT_A_DUMP_FILE_AT_ALL_1234567890")
    assert res["status"] == "unavailable"
