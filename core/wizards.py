"""YAML-backed Interactive Guided Diagnostic Decision Trees."""

import os
from typing import Any, Dict

import yaml

_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WIZARDS_YAML_PATH = os.path.join(_PROJECT_ROOT, "rules", "wizards.yaml")


def load_wizards(path: str = WIZARDS_YAML_PATH) -> Dict[str, Dict[str, Any]]:
    with open(path, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f)
    if not isinstance(data, dict):
        raise ValueError("rules/wizards.yaml must contain a mapping of wizard trees")
    return data


DIAGNOSTIC_TREES: Dict[str, Dict[str, Any]] = load_wizards()
