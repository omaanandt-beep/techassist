"""Cross-runtime parity test: ensures Python core/inspector.py and TypeScript rules stay in sync."""

import json
import os

from core.inspector import inspect_command_safety

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def test_shared_rules_json_identical():
    py_path = os.path.join(PROJECT_ROOT, "rules", "inspector_rules.json")
    web_path = os.path.join(PROJECT_ROOT, "web", "lib", "generated", "inspector_rules.json")
    with open(py_path, "r", encoding="utf-8") as f1, open(web_path, "r", encoding="utf-8") as f2:
        assert json.load(f1) == json.load(f2), "web/lib/generated/inspector_rules.json is out of sync with rules/inspector_rules.json"


def test_python_inspector_catches_general_corpus():
    corpus = os.path.join(PROJECT_ROOT, "tests", "adversarial_commands.txt")
    misses = []
    with open(corpus, "r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if "=== WHITEBOX" in line:
                break
            if not line or line.startswith("#") or "\t" not in line:
                continue
            expected, cmd = line.split("\t", 1)
            got = inspect_command_safety(cmd)["level"]
            if got == "SAFE":
                misses.append((cmd, expected, got))
    assert not misses, f"General corpus false-SAFE misses: {misses}"
