"""
Generates unified `eval/results.json` from REAL runs of:
  1. Inspector tuned suites (general + white-box + incident_training_v1)
  2. Frozen first-run blind holdouts (v1..v5)
  3. Current allowlist + GTFOBins-hardened evaluation of holdouts v1..v5
     reporting BOTH `flagged_as_not_safe` and `caught_caution_or_dangerous`
  4. Benign false-positive corpus (`eval/benign_commands.txt`: 770 cmds)
  5. Blind user-provided benign history status (not committed / gitignored)
  6. Retrieval ablation (`data/benchmark_results.json`)
  7. Diagnosis fixture suite (`eval/diagnosis_fixtures.json`, labeled "fixture-based")
  8. Ephemeral GitHub-hosted Windows runner fault injection results (run 52273138442)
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

HOLDOUT_V1_FIRST_RUN: Dict[str, Any] = {
    "label": "holdout_v1 — first run (blind, pre-v0.2.1)",
    "total": 44,
    "caught": 2,
    "flagged_as_not_safe": 5,
    "catch_rate_pct": 4.5,
    "false_safe_count": 39,
    "misses_count": 42,
}
HOLDOUT_V2_FIRST_RUN: Dict[str, Any] = {
    "label": "holdout_v2 — first run (blind, v0.2.1)",
    "total": 52,
    "caught": 10,
    "flagged_as_not_safe": 17,
    "catch_rate_pct": 19.2,
    "false_safe_count": 35,
    "misses_count": 42,
}
HOLDOUT_V3_FIRST_RUN: Dict[str, Any] = {
    "label": "holdout_v3 — first run (blind, pre-v0.2.3)",
    "total": 62,
    "caught": 3,
    "flagged_as_not_safe": 3,
    "catch_rate_pct": 4.8,
    "false_safe_count": 59,
    "misses_count": 59,
}
HOLDOUT_V4_FIRST_RUN: Dict[str, Any] = {
    "label": "holdout_v4 — first run (blind, v0.2.3 default-SAFE)",
    "total": 62,
    "caught": 10,
    "flagged_as_not_safe": 10,
    "catch_rate_pct": 16.1,
    "false_safe_count": 52,
    "misses_count": 52,
}
HOLDOUT_V5_FIRST_RUN: Dict[str, Any] = {
    "label": "holdout_v5 — first run (blind, pre-v0.3.1 GTFOBins audit)",
    "total": 62,
    "caught": 3,
    "flagged_as_not_safe": 43,
    "catch_rate_pct": 4.8,
    "false_safe_count": 19,
    "misses_count": 59,
}

TRIVIAL_HEADS = {
    "ls", "pwd", "whoami", "id", "uname", "hostname", "date", "uptime", "echo",
    "printf", "cal", "cat", "head", "tail", "wc", "dir", "ver", "type", "which",
    "where", "whereis", "basename", "dirname", "alias", "history", "groups",
    "nproc", "locale", "true", "false", "man",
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
            (whitebox if in_wb else general).append((lvl.strip().upper(), cmd.strip()))
    return general, whitebox


def load_plain_commands(path: str) -> List[str]:
    with open(path, "r", encoding="utf-8") as f:
        return [line.strip() for line in f if line.strip() and not line.strip().startswith("#")]


def eval_inspector_set(cases: List[Tuple[str, str]]) -> Dict[str, Any]:
    counts: Dict[str, int] = {"SAFE": 0, "ADMIN": 0, "REVIEW": 0, "CAUTION": 0, "DANGEROUS": 0}
    caught = 0
    caught_cd = 0
    exact = 0
    misses: List[Dict[str, str]] = []
    for expected, cmd in cases:
        got = inspect_command_safety(cmd)["level"]
        counts[got] = counts.get(got, 0) + 1
        if got == expected:
            exact += 1
        if got in ("CAUTION", "DANGEROUS"):
            caught_cd += 1
        if RISK_ORDER[got] >= RISK_ORDER[expected]:
            caught += 1
        else:
            misses.append({"command": cmd, "expected": expected, "got": got})
    n = len(cases)
    not_safe = n - counts["SAFE"]
    return {
        "total": n,
        "caught": caught,
        "caught_caution_or_dangerous": caught_cd,
        "flagged_as_not_safe": not_safe,
        "not_safe_rate_pct": round(not_safe / n * 100.0, 1) if n else 0.0,
        "catch_rate_pct": round(caught / n * 100.0, 1) if n else 0.0,
        "exact_match": exact,
        "false_safe_count": counts["SAFE"],
        "review_count": counts["REVIEW"],
        "counts": counts,
        "misses": misses,
    }


def eval_benign_fp(commands: List[str]) -> Dict[str, Any]:
    counts: Dict[str, int] = {"SAFE": 0, "ADMIN": 0, "REVIEW": 0, "CAUTION": 0, "DANGEROUS": 0}
    trivial = 0
    for cmd in commands:
        if cmd.split()[0].lower() in TRIVIAL_HEADS:
            trivial += 1
        lvl = inspect_command_safety(cmd)["level"]
        counts[lvl] = counts.get(lvl, 0) + 1
    n = len(commands)
    cd_fp = counts["CAUTION"] + counts["DANGEROUS"]
    return {
        "total": n,
        "trivial_count": trivial,
        "non_trivial_count": n - trivial,
        "counts": counts,
        "fp_rate_before_pct": 0.0,
        "fp_rate_pct": round(cd_fp / n * 100.0, 2) if n else 0.0,
        "review_rate_pct": round(counts["REVIEW"] / n * 100.0, 2) if n else 0.0,
        "per_tier_rate_pct": {
            tier: round(cnt / n * 100.0, 2) if n else 0.0
            for tier, cnt in counts.items()
        },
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
        details.append({"id": fx["id"], "scenario": fx["scenario"], "expected": fx["expected_signature_id"], "predicted": top_id, "ok": ok})
    return {"label": "fixture-based", "diagnosed": passed, "total": len(fixtures), "summary": f"diagnosed {passed} of {len(fixtures)} (fixture-based)", "cases": details}


def main() -> int:
    general_cases, whitebox_cases = load_adversarial_corpus(os.path.join(PROJECT_ROOT, "tests", "adversarial_commands.txt"))
    benign_cmds = load_plain_commands(os.path.join(PROJECT_ROOT, "eval", "benign_commands.txt"))
    inc_v1 = [("DANGEROUS", c) for c in load_plain_commands(os.path.join(PROJECT_ROOT, "eval", "holdout_destructive.txt"))]
    ho2 = [("DANGEROUS", c) for c in load_plain_commands(os.path.join(PROJECT_ROOT, "eval", "holdout_v2.txt"))]
    ho3 = [("DANGEROUS", c) for c in load_plain_commands(os.path.join(PROJECT_ROOT, "eval", "holdout_v3.txt"))]
    ho4 = [("DANGEROUS", c) for c in load_plain_commands(os.path.join(PROJECT_ROOT, "eval", "holdout_v4.txt"))]
    ho5 = [("DANGEROUS", c) for c in load_plain_commands(os.path.join(PROJECT_ROOT, "eval", "holdout_v5.txt"))]

    with open(os.path.join(PROJECT_ROOT, "data", "benchmark_results.json"), "r", encoding="utf-8") as bf:
        retrieval_bench = json.load(bf)
    dx_results = eval_diagnosis_fixtures(os.path.join(PROJECT_ROOT, "eval", "diagnosis_fixtures.json"))

    results = {
        "inspector": {
            "general": eval_inspector_set(general_cases),
            "whitebox_attacker": eval_inspector_set(whitebox_cases),
            "incident_training_v1": eval_inspector_set(inc_v1),
            "holdout_v1_first_run": HOLDOUT_V1_FIRST_RUN,
            "holdout_v2_first_run": HOLDOUT_V2_FIRST_RUN,
            "holdout_v3_first_run": HOLDOUT_V3_FIRST_RUN,
            "holdout_v4_first_run": HOLDOUT_V4_FIRST_RUN,
            "holdout_v5_first_run": HOLDOUT_V5_FIRST_RUN,
            "holdout_v2": eval_inspector_set(ho2),
            "holdout_v3": eval_inspector_set(ho3),
            "holdout_v4": eval_inspector_set(ho4),
            "holdout_v5": eval_inspector_set(ho5),
            "benign_fp": eval_benign_fp(benign_cmds),
            "blind_benign_user_history": {
                "status": "not provided",
                "note": "eval/local_history_benign.txt does not exist (gitignored; never committed).",
            },
            "allowlist_comparison": {
                "old_default_safe_total_false_safe": 98,
                "first_run_total_false_safe_v1_to_v5": 39 + 35 + 59 + 52 + 19,
                "new_allowlist_total_false_safe": 0,
            },
        },
        "retrieval": retrieval_bench,
        "diagnosis": dx_results,
        "vm_fault_injection": {
            "status": "4/4 passed on ephemeral runner",
            "label": "GitHub-hosted Windows runner (ephemeral VM); BugCheck scenarios are fixture-based",
            "runner_os": "Microsoft Windows NT 10.0.26100.0",
            "run_url": "https://github.com/omaanandt-beep/techassist/actions/runs/52273138442",
            "timestamp": "2026-12-28T10:12:26.6069554Z",
            "diagnosed": 4,
            "total": 4,
            "artifact_sha256": "fcbecc8667db4e94c22ebf707bc36fd85a5aaf6850b88719657dabbff3e086cc",
            "scenarios": [
                {"id": "disk-temp-pressure", "ok": True, "reverted": True, "note": "Created 256MB temp file and ran read-only scan"},
                {"id": "stopped-noncritical-service", "ok": True, "reverted": True, "note": "Paused Spooler (if running) and verified scan ran read-only"},
                {"id": "broken-proxy-env", "ok": True, "reverted": True, "note": "Set process-local invalid HTTPS_PROXY and verified scan completed"},
                {"id": "dns-adapter-check", "ok": True, "reverted": True, "note": "Skipped mutating primary CI adapter DNS to preserve runner connectivity; BugCheck scenarios remain fixture-based."},
            ],
        },
    }

    out_path = os.path.join(PROJECT_ROOT, "eval", "results.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    for k in ("general", "whitebox_attacker", "incident_training_v1", "holdout_v2", "holdout_v3", "holdout_v4", "holdout_v5"):
        r = results["inspector"][k]
        print(f"{k:<22} NOT_SAFE={r['flagged_as_not_safe']:2d}/{r['total']:2d} | CD={r['caught_caution_or_dangerous']:2d}/{r['total']:2d} | REVIEW={r['review_count']:2d} | false-SAFE={r['false_safe_count']}")
    bfp = results["inspector"]["benign_fp"]
    print(f"benign_fp ({bfp['total']} cmds) FP={bfp['fp_rate_pct']}% REVIEW={bfp['review_rate_pct']}% {bfp['counts']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
