"""Tests for .techassist.yml policy validation and SARIF 2.1.0 formatter."""

import pytest
import jsonschema

from core.policy import apply_policy, load_policy
from core.sarif import findings_to_sarif


def test_policy_load_and_apply(tmp_path):
    p = tmp_path / ".techassist.yml"
    p.write_text(
        "version: 1\nallow:\n  - '^echo '\ndeny:\n  - 'prod-db'\nseverity_overrides:\n  'git push': 'CAUTION'\nfail_on: 'DANGEROUS'\n",
        encoding="utf-8",
    )
    pol = load_policy(str(p))
    assert apply_policy("echo hello", "CAUTION", pol) == "SAFE"
    assert apply_policy("psql prod-db", "SAFE", pol) == "DANGEROUS"
    assert apply_policy("git push origin dev", "SAFE", pol) == "CAUTION"


def test_policy_rejects_invalid_schema(tmp_path):
    p = tmp_path / ".techassist.yml"
    p.write_text("unknown_key: true\n", encoding="utf-8")
    with pytest.raises(jsonschema.ValidationError):
        load_policy(str(p))


def test_sarif_output_structure():
    sarif = findings_to_sarif([
        {"file": "deploy.sh", "line": 4, "command": "rm -rf ./tmp", "level": "DANGEROUS", "reason": "Recursive delete"},
        {"file": "deploy.sh", "line": 5, "command": "ls -la", "level": "SAFE", "reason": ""},
    ])
    assert sarif["version"] == "2.1.0"
    results = sarif["runs"][0]["results"]
    assert len(results) == 1
    assert results[0]["level"] == "error"
    assert results[0]["locations"][0]["physicalLocation"]["artifactLocation"]["uri"] == "deploy.sh"
