"""YAML-backed Deterministic Error Decoder & Ranked Diagnosis Engine."""

import os
import re
from typing import Any, Dict, List, Optional

import yaml

_PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIGNATURES_YAML_PATH = os.path.join(_PROJECT_ROOT, "rules", "signatures.yaml")

_SEVERITY_WEIGHT = {"Critical": 0.12, "High": 0.08, "Medium": 0.04, "Low": 0.0}


def load_signatures(path: str = SIGNATURES_YAML_PATH) -> List[Dict[str, Any]]:
    with open(path, "r", encoding="utf-8") as f:
        data = yaml.safe_load(f)
    if not isinstance(data, list):
        raise ValueError("rules/signatures.yaml must contain a list of signature objects")
    return data


ERROR_SIGNATURES: List[Dict[str, Any]] = load_signatures()


def rank_diagnoses(
    raw_text: str,
    snapshot: Optional[Dict[str, Any]] = None,
    top_n: int = 5,
) -> List[Dict[str, Any]]:
    """
    Scores and ranks matching error signatures with confidence (0.0-1.0), evidence list,
    fix steps, and commands. Optionally boosts confidence using read-only SystemSnapshot context.
    """
    text = (raw_text or "").strip()
    if not text:
        return []

    ranked: List[Dict[str, Any]] = []
    for sig in ERROR_SIGNATURES:
        matched_tokens: List[str] = []
        evidence: List[str] = []

        for pat in sig["patterns"]:
            m = re.search(pat, text, flags=re.IGNORECASE)
            if m:
                tok = m.group(0)
                if tok not in matched_tokens:
                    matched_tokens.append(tok)
                    evidence.append(f"Matched error pattern '{tok}'")

        if not matched_tokens:
            continue

        # Base confidence increases with multiple corroborating pattern hits
        base = 0.72 + min(0.18, (len(matched_tokens) - 1) * 0.10) + _SEVERITY_WEIGHT.get(sig["severity"], 0.0) * 0.3

        # Optional contextual evidence from read-only collector snapshot
        if snapshot:
            bugchecks = (snapshot.get("bugchecks") or {}).get("data") or []
            if sig["category"] == "Windows BSOD" and bugchecks:
                codes = {str(b.get("bugcheck_code", "")).lower() for b in bugchecks}
                for tok in matched_tokens:
                    if tok.lower() in codes:
                        base += 0.10
                        evidence.append(f"Corroborated by Windows Event ID 1001 ({tok})")
            disks = (snapshot.get("disks") or {}).get("data") or []
            if any(d.get("health_status", "").lower() not in ("healthy", "unknown", "") for d in disks):
                if sig["id"] in ("bsod_kernel_data_inpage", "bsod_ntfs_file_system", "bsod_critical_process", "bsod_whea"):
                    base += 0.08
                    evidence.append("Corroborated by non-Healthy physical disk status")

        confidence = round(min(0.99, base), 2)
        ranked.append(
            {
                **sig,
                "matched_token": matched_tokens[0],
                "matched_tokens": matched_tokens,
                "confidence": confidence,
                "evidence": evidence,
            }
        )

    ranked.sort(key=lambda item: (item["confidence"], len(item["matched_tokens"])), reverse=True)
    return ranked[:top_n]


def decode_error_text(raw_text: str) -> Optional[Dict[str, Any]]:
    """Backwards-compatible top-1 deterministic signature decoder."""
    ranked = rank_diagnoses(raw_text, top_n=1)
    return ranked[0] if ranked else None
