"""Tests for YAML rules validation and the ranked diagnosis engine."""

from core.decoder import ERROR_SIGNATURES, rank_diagnoses
from core.wizards import DIAGNOSTIC_TREES
from scripts.validate_rules import validate_all


def test_rules_yaml_schemas_valid():
    assert validate_all() == 0
    assert len(ERROR_SIGNATURES) >= 40
    assert len(DIAGNOSTIC_TREES) >= 4


def test_ranked_diagnosis_with_snapshot_boost():
    text = "BSOD MEMORY_MANAGEMENT 0x0000001A and also VCRUNTIME140.dll missing"
    plain = rank_diagnoses(text)
    assert len(plain) >= 2
    assert plain[0]["id"] == "bsod_memory_mgmt"
    assert 0.0 < plain[0]["confidence"] <= 0.99
    assert len(plain[0]["evidence"]) >= 2

    snap = {"bugchecks": {"data": [{"bugcheck_code": "0x0000001a"}]}}
    boosted = rank_diagnoses(text, snapshot=snap)
    assert boosted[0]["confidence"] >= plain[0]["confidence"]
    assert any("Event ID 1001" in e for e in boosted[0]["evidence"])
