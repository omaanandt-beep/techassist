"""SARIF 2.1.0 formatter for TechAssist file scanner findings (`core/sarif.py`)."""

from typing import Any, Dict, List

_LEVEL_MAP = {
    "DANGEROUS": "error",
    "CAUTION": "warning",
    "REVIEW": "note",
    "ADMIN": "note",
    "SAFE": "none",
}


def findings_to_sarif(findings: List[Dict[str, Any]], version: str = "0.3.5") -> Dict[str, Any]:
    results = []
    for item in findings:
        lvl = str(item.get("level", "CAUTION")).upper()
        if lvl == "SAFE":
            continue
        results.append(
            {
                "ruleId": f"techassist/{lvl.lower()}",
                "level": _LEVEL_MAP.get(lvl, "warning"),
                "message": {"text": f"{item.get('command', '')} — {item.get('reason', lvl)}"},
                "locations": [
                    {
                        "physicalLocation": {
                            "artifactLocation": {"uri": str(item.get("file", "")).replace("\\", "/")},
                            "region": {"startLine": max(1, int(item.get("line", 1)))},
                        }
                    }
                ],
            }
        )

    return {
        "$schema": "https://json.schemastore.org/sarif-2.1.0.json",
        "version": "2.1.0",
        "runs": [
            {
                "tool": {
                    "driver": {
                        "name": "TechAssist",
                        "version": version,
                        "informationUri": "https://omaanandt-beep.github.io/techassist/",
                        "rules": [
                            {"id": "techassist/dangerous", "shortDescription": {"text": "High-risk destructive or remote-exec command"}},
                            {"id": "techassist/caution", "shortDescription": {"text": "Potentially risky or unparseable command"}},
                            {"id": "techassist/admin", "shortDescription": {"text": "Command requiring elevated privileges"}},
                        ],
                    }
                },
                "results": results,
            }
        ],
    }
