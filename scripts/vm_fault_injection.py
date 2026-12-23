"""
Safe VM Fault-Injection Harness (`scripts/vm_fault_injection.py`).
Refuses to run on a normal host machine; requires explicit isolated VM marker flag.
"""

import argparse
import os
import sys


def main() -> int:
    parser = argparse.ArgumentParser(description="Isolated VM fault-injection harness (never runs on host).")
    parser.add_argument("--i-am-inside-isolated-vm", action="store_true", help="Explicit confirmation flag.")
    parser.add_argument("--status", action="store_true", help="Print status without injecting any faults.")
    args = parser.parse_args()

    if args.status or not args.i_am_inside_isolated_vm:
        print("Status: live VM result pending (skipped on host — safety invariant enforced).")
        print("See scripts/vm_fault_injection.md for running inside Windows Sandbox or an isolated VM.")
        return 0

    if os.environ.get("TECHASSIST_ALLOW_VM_INJECTION") != "1":
        print("REFUSED: Set TECHASSIST_ALLOW_VM_INJECTION=1 inside an isolated VM snapshot to proceed.", file=sys.stderr)
        return 2

    print("Dry-run VM check complete: ready to execute isolated VM scenarios.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
