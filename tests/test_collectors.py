"""Fixture-based tests for strictly read-only Windows collectors."""

import json

from collectors import parsers, windows


def test_parse_bugcheck_json():
    fixture = json.dumps([
        {
            "TimeCreated": "2026-12-23T12:00:00+00:00",
            "Id": 1001,
            "Message": "The computer has rebooted from a bugcheck. The bugcheck was: 0x0000001a (0x0000000000041792, 0xfffff80012345678, 0x0000000000000001, 0x0000000000000000). A dump was saved in: C:\\Windows\\Minidump\\122326-12345-01.dmp.",
        }
    ])
    events = parsers.parse_bugcheck_json(fixture)
    assert len(events) == 1
    assert events[0].bugcheck_code == "0x0000001a"
    assert events[0].dump_path == "C:\\Windows\\Minidump\\122326-12345-01.dmp"


def test_parse_ipconfig():
    fixture = """
Windows IP Configuration

   Host Name . . . . . . . . . . . . : WORKSTATION-01

Wireless LAN adapter Wi-Fi:

   DHCP Enabled. . . . . . . . . . . : Yes
   IPv4 Address. . . . . . . . . . . : 192.168.1.42(Preferred)
   Subnet Mask . . . . . . . . . . . : 255.255.255.0
   Default Gateway . . . . . . . . . : 192.168.1.1
   DNS Servers . . . . . . . . . . . : 1.1.1.1
                                       8.8.8.8

Ethernet adapter Ethernet:

   Media State . . . . . . . . . . . : Media disconnected
"""
    snap = parsers.parse_ipconfig(fixture)
    assert snap.hostname == "WORKSTATION-01"
    assert len(snap.adapters) == 2
    wifi = snap.adapters[0]
    assert wifi.ipv4 == "192.168.1.42"
    assert wifi.default_gateway == "192.168.1.1"
    assert wifi.dns_servers == ["1.1.1.1", "8.8.8.8"]
    assert wifi.dhcp_enabled is True
    assert snap.adapters[1].media_state == "media disconnected"


def test_parse_disks_json():
    fixture = json.dumps({
        "FriendlyName": "Samsung SSD 980 PRO",
        "MediaType": "SSD",
        "BusType": "NVMe",
        "HealthStatus": "Healthy",
        "OperationalStatus": "OK",
        "Size": 1000204886016,
        "Temperature": 41,
        "Wear": 3,
    })
    disks = parsers.parse_disks_json(fixture)
    assert len(disks) == 1
    assert disks[0].friendly_name == "Samsung SSD 980 PRO"
    assert disks[0].size_gb == 931.5
    assert disks[0].smart_temperature_c == 41
    assert disks[0].wear_pct == 3


def test_parse_battery_xml():
    fixture = """<?xml version="1.0" encoding="utf-8"?>
    <BatteryReport xmlns="http://schemas.microsoft.com/battery/2012">
      <Batteries>
        <Battery>
          <DesignCapacity>50000</DesignCapacity>
          <FullChargeCapacity>40000</FullChargeCapacity>
          <CycleCount>215</CycleCount>
        </Battery>
      </Batteries>
    </BatteryReport>"""
    rep = parsers.parse_battery_xml(fixture)
    assert rep.status == "ok"
    assert rep.health_pct == 80.0
    assert rep.cycle_count == 215


def test_parse_updates_and_drivers():
    updates = parsers.parse_updates_json(json.dumps([{"HotFixID": "KB5048667", "Description": "Security Update", "InstalledOn": "2026-12-10"}]))
    assert updates[0].hotfix_id == "KB5048667"
    drivers = parsers.parse_drivers_json(json.dumps([{"DeviceName": "NVIDIA RTX 4060", "Manufacturer": "NVIDIA", "DriverVersion": "32.0.15.6614", "DriverDate": "2026-11-01", "InfName": "oem12.inf"}]))
    assert drivers[0].device_name == "NVIDIA RTX 4060"


def test_graceful_unavailable_on_non_windows(monkeypatch):
    monkeypatch.setattr(windows.platform, "system", lambda: "Linux")
    res = windows.collect_bugcheck_events()
    assert res.status == "unavailable"
    assert res.read_only is True
    assert res.data is None
