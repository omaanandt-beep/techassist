# Isolated VM Fault-Injection Guide

> **Safety rule:** NEVER inject faults on your host workstation. Run fault-injection scenarios only inside **Windows Sandbox** or an isolated **Hyper-V / VirtualBox Windows VM** with a clean snapshot.

## Status
**Live VM result pending** — this host does not have an isolated Windows VM configured for automated fault injection in this session.

## Planned Scenarios (Inside Isolated VM Only)
1. Temporarily set a bogus DNS server (`192.0.2.1`) on the VM adapter -> run `techassist scan` -> verify DNS diagnosis.
2. Disable the VM's secondary virtual NIC -> verify `net` collector reports disconnected state.
3. Fill a scratch VHDX file -> verify disk low-space detection and `scan --diff`.
4. Reset VM snapshot to clean state afterward.
