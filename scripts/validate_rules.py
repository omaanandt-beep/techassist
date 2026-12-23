"""Validate rules/*.yaml against JSON Schemas in rules/schemas/."""

import json
import os
import sys

import jsonschema
import yaml

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHECKS = [
    ("rules/signatures.yaml", "rules/schemas/signatures.schema.json"),
    ("rules/wizards.yaml", "rules/schemas/wizards.schema.json"),
]


def validate_all() -> int:
    for yaml_rel, schema_rel in CHECKS:
        yaml_path = os.path.join(PROJECT_ROOT, yaml_rel)
        schema_path = os.path.join(PROJECT_ROOT, schema_rel)
        with open(yaml_path, "r", encoding="utf-8") as yf:
            data = yaml.safe_load(yf)
        with open(schema_path, "r", encoding="utf-8") as sf:
            schema = json.load(sf)

        jsonschema.validate(instance=data, schema=schema)

        # Extra semantic checks
        if "signatures.yaml" in yaml_rel:
            ids = [item["id"] for item in data]
            if len(ids) != len(set(ids)):
                raise ValueError(f"Duplicate signature IDs found in {yaml_rel}")
            print(f"OK: {yaml_rel} ({len(data)} signatures valid)")
        elif "wizards.yaml" in yaml_rel:
            for name, tree in data.items():
                if tree["start"] not in tree["nodes"]:
                    raise ValueError(f"Wizard '{name}' missing start node '{tree['start']}'")
                for nid, node in tree["nodes"].items():
                    if not node.get("result"):
                        for _, target in node["options"]:
                            if target not in tree["nodes"]:
                                raise ValueError(f"Wizard '{name}.{nid}' points to missing node '{target}'")
            print(f"OK: {yaml_rel} ({len(data)} wizards valid)")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(validate_all())
    except Exception as exc:
        print(f"SCHEMA VALIDATION FAILED: {exc}", file=sys.stderr)
        raise SystemExit(1)
