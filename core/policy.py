"""
Per-repo `.techassist.yml` policy loader with JSON Schema validation (`core/policy.py`).
Supports allow/deny regex patterns and severity overrides.
"""

import os
import re
from typing import Any, Dict, List

import jsonschema
import yaml

from core.inspector import RISK_ORDER

POLICY_SCHEMA: Dict[str, Any] = {
    "type": "object",
    "additionalProperties": False,
    "properties": {
        "version": {"type": "integer"},
        "allow": {"type": "array", "items": {"type": "string"}},
        "deny": {"type": "array", "items": {"type": "string"}},
        "severity_overrides": {
            "type": "object",
            "additionalProperties": {"type": "string", "enum": ["SAFE", "ADMIN", "REVIEW", "CAUTION", "DANGEROUS"]},
        },
        "fail_on": {"type": "string", "enum": ["DANGEROUS", "CAUTION", "REVIEW", "ADMIN", "NONE"]},
    },
}

DEFAULT_POLICY: Dict[str, Any] = {
    "version": 1,
    "allow": [],
    "deny": [],
    "severity_overrides": {},
    "fail_on": "DANGEROUS",
}


def load_policy(path: str) -> Dict[str, Any]:
    if not path or not os.path.isfile(path):
        return dict(DEFAULT_POLICY)
    with open(path, "r", encoding="utf-8") as f:
        raw = yaml.safe_load(f) or {}
    jsonschema.validate(instance=raw, schema=POLICY_SCHEMA)
    merged = dict(DEFAULT_POLICY)
    merged.update(raw)
    return merged


def apply_policy(command: str, verdict: str, policy: Dict[str, Any]) -> str:
    for pat in policy.get("allow", []):
        if re.search(pat, command, flags=re.IGNORECASE):
            return "SAFE"
    for pat in policy.get("deny", []):
        if re.search(pat, command, flags=re.IGNORECASE):
            return "DANGEROUS"
    best = verdict
    for pat, override_lvl in (policy.get("severity_overrides") or {}).items():
        if re.search(pat, command, flags=re.IGNORECASE):
            if RISK_ORDER[override_lvl] > RISK_ORDER[best]:
                best = override_lvl
    return best
