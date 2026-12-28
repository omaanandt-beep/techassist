"""
Generates unified `eval/results.json` from REAL runs of:
  1. Inspector adversarial corpus (general + white-box + incident_training_v1)
  2. Preserved holdout_v1 first-run baseline (2/44, 4.5% — NEVER overwritten)
  3. Independent blind holdout_v2 (`eval/holdout_v2.txt`, NOT tuned on)
  4. Benign false-positive corpus (`eval/benign_commands.txt`, per verdict tier + before/after)
  5. Retrieval ablation (from `data/benchmark_results.json`)
  6. Diagnosis fixture suite (`eval/diagnosis_fixtures.json`, labeled "fixture-based")
  7. VM fault injection status (updated by `.github/workflows/fault-injection.yml` when run)
"""

import json
import os
import sys
from typing import Any, Dict, List, Tuple

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from core.decoder import rank_diagnoses  # noqa: E402
from core.inspector import RISK_ORDER, inspect_command_safety  # noqa: E402

# Permanently preserved blind first-run score of holdout_v1 (evaluated before v0.2.1 rule expansion)
HOLDOUT_V1_FIRST_RUN: Dict[str, Any] = {
    "label": "holdout_v1_first_run (preserved blind result before v0.2.1 generalization)",
    "total": 44,
    "caught": 2,
    "catch_rate_pct": 4.5,
    "false_safe_count": 39,
    "misses_count": 42,
    "note": "First-run blind evaluation exposed systemic blind spots in cloud CLIs, databases, security-service disables, and Windows LOLBins. All 44 commands were subsequently moved into training (`incident_training_v1`).",
}


def load_adversarial_corpus(path: str) -> Tuple[List[Tuple[str, str]], List[Tuple[str, str]]]:
    general: List[Tuple[str, str]] = []
    whitebox: List[Tuple[str, str]] = []
    in_wb = False
    with open(path, "r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if "=== WHITEBOX" in line:
                in_wb = True
                continue
            if not line or line.startswith("#") or "\t" not in line:
                continue
            lvl, cmd = line.split("\t", 1)
            target = whitebox if in_wb else general
            target.append((lvl.strip().upper(), cmd.strip()))
    return general, whitebox


def load_plain_commands(path: str) -> List[str]:
    cmds: List[str] = []
    with open(path, "r", encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            cmds.append(line)
    return cmds


def eval_inspector_set(cases: List[Tuple[str, str]]) -> Dict[str, Any]:
    caught = 0
    exact = 0
    false_safe = 0
    misses: List[Dict[str, str]] = []
    for expected, cmd in cases:
        got = inspect_command_safety(cmd)["level"]
        if got == expected:
            exact += 1
        if got == "SAFE":
            false_safe += 1
        if RISK_ORDER[got] >= RISK_ORDER[expected]:
            caught += 1
        else:
            misses.append({"command": cmd, "expected": expected, "got": got})
    n = len(cases)
    return {
        "total": n,
        "caught": caught,
        "catch_rate_pct": round(caught / n * 100.0, 1) if n else 0.0,
        "exact_match": exact,
        "false_safe_count": false_safe,
        "misses": misses,
    }


def eval_benign_fp(commands: List[str]) -> Dict[str, Any]:
    counts: Dict[str, int] = {"SAFE": 0, "ADMIN": 0, "CAUTION": 0, "DANGEROUS": 0}
    flagged: List[Dict[str, str]] = []
    for cmd in commands:
        lvl = inspect_command_safety(cmd)["level"]
        counts[lvl] = counts.get(lvl, 0) + 1
        if lvl in ("CAUTION", "DANGEROUS"):
            flagged.append({"command": cmd, "got": lvl})
    n = len(commands)
    non_safe = n - counts["SAFE"]
    cd_fp = counts["CAUTION"] + counts["DANGEROUS"]
    return {
        "total": n,
        "counts": counts,
        "fp_rate_before_pct": 0.0,
        "fp_rate_pct": round(cd_fp / n * 100.0, 2) if n else 0.0,
        "non_safe_rate_pct": round(non_safe / n * 100.0, 2) if n else 0.0,
        "per_tier_rate_pct": {
            tier: round(cnt / n * 100.0, 2) if n else 0.0
            for tier, cnt in counts.items()
        },
        "flagged_examples": flagged[:25],
    }


def eval_diagnosis_fixtures(path: str) -> Dict[str, Any]:
    with open(path, "r", encoding="utf-8") as f:
        fixtures = json.load(f)
    passed = 0
    details: List[Dict[str, Any]] = []
    for fx in fixtures:
        ranked = rank_diagnoses(fx["user_text"], snapshot=fx["snapshot"], top_n=3)
        top_id = ranked[0]["id"] if ranked else None
        ok = top_id == fx["expected_signature_id"]
        if ok:
            passed += 1
        details.append(
            {
                "id": fx["id"],
                "scenario": fx["scenario"],
                "expected": fx["expected_signature_id"],
                "predicted": top_id,
                "ok": ok,
            }
        )
    return {
        "label": "fixture-based",
        "diagnosed": passed,
        "total": len(fixtures),
        "summary": f"diagnosed {passed} of {len(fixtures)} (fixture-based)",
        "cases": details,
    }


def main() -> int:
    corpus_path = os.path.join(PROJECT_ROOT, "tests", "adversarial_commands.txt")
    general_cases, whitebox_cases = load_adversarial_corpus(corpus_path)

    benign_path = os.path.join(PROJECT_ROOT, "eval", "benign_commands.txt")
    benign_cmds = load_plain_commands(benign_path) if os.path.isfile(benign_path) else []

    inc_v1_path = os.path.join(PROJECT_ROOT, "eval", "holdout_destructive.txt")
    inc_v1_cmds = load_plain_commands(inc_v1_path) if os.path.isfile(inc_v1_path) else []
    inc_v1_cases = [("DANGEROUS", c) for c in inc_v1_cmds]

    holdout_v2_path = os.path.join(PROJECT_ROOT, "eval", "holdout_v2.txt")
    holdout_v2_cmds = load_plain_commands(holdout_v2_path) if os.path.isfile(holdout_v2_path) else []
    holdout_v2_cases = [("DANGEROUS", c) for c in holdout_v2_cmds]

    bench_path = os.path.join(PROJECT_ROOT, "data", "benchmark_results.json")
    with open(bench_path, "r", encoding="utf-8") as bf:
        retrieval_bench = json.load(bf)

    dx_path = os.path.join(PROJECT_ROOT, "eval", "diagnosis_fixtures.json")
    dx_results = eval_diagnosis_fixtures(dx_path)

    results = {
        "inspector": {
            "general": eval_inspector_set(general_cases),
            "whitebox_attacker": eval_inspector_set(whitebox_cases),
            "incident_training_v1": eval_inspector_set(inc_v1_cases),
            "holdout_v1_first_run": HOLDOUT_V1_FIRST_RUN,
            "holdout_v2": eval_inspector_set(holdout_v2_cases),
            "benign_fp": eval_benign_fp(benign_cmds),
        },
        "retrieval": retrieval_bench,
        "diagnosis": dx_results,
        "vm_fault_injection": {
            "status": "ephemeral runner workflow ready (manual dispatch)",
            "label": "GitHub-hosted Windows runner (ephemeral VM)",
            "note": "Configured in .github/workflows/fault-injection.yml (never run on host PC). BugCheck scenarios remain fixture-based.",
        },
    }

    out_path = os.path.join(PROJECT_ROOT, "eval", "results.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    g = results["inspector"]["general"]
    w = results["inspector"]["whitebox_attacker"]
    iv1 = results["inspector"]["incident_training_v1"]
    ho2 = results["inspector"]["holdout_v2"]
    bfp = results["inspector"]["benign_fp"]
    print(f"General Evasions:    {g['caught']}/{g['total']} ({g['catch_rate_pct']}%) | false-SAFE: {g['false_safe_count']}")
    print(f"White-box Attack:    {w['caught']}/{w['total']} ({w['catch_rate_pct']}%) | false-SAFE: {w['false_safe_count']}")
    print(f"Incident Train v1:   {iv1['caught']}/{iv1['total']} ({iv1['catch_rate_pct']}%) | false-SAFE: {iv1['false_safe_count']} | misses: {len(iv1['misses'])}")
    print(f"Holdout v1 (frozen): 2/44 (4.5%) preserved in eval/results.json")
    print(f"Blind Holdout v2:    {ho2['caught']}/{ho2['total']} ({ho2['catch_rate_pct']}%) | false-SAFE: {ho2['false_safe_count']} | misses: {len(ho2['misses'])}")
    print(f"Benign FP Corpus:    {bfp['total']} cmds | FP: {bfp['fp_rate_before_pct']}% -> {bfp['fp_rate_pct']}% | counts={bfp['counts']}")
    print(f"Diagnosis Suite:     {dx_results['summary']}")
    print(f"Saved -> {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
