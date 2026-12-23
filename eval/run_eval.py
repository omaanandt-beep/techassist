"""
TechAssist — Reproducible Ablation & Evaluation Suite (`eval/run_eval.py`).

Evaluates four retrieval strategies on `eval/dataset.json`:
  1. word         — Word n-gram (1,2) TF-IDF + cosine similarity
  2. char         — Character n-gram (char_wb 3,5) TF-IDF + cosine similarity
  3. hybrid       — Blended Word + Char TF-IDF with overlap guard
  4. hybrid+dense — Hybrid TF-IDF fused with ONNX BAAI/bge-small-en-v1.5 (fastembed)

Methodology:
  - Thresholds are selected on the `train` split ONLY (maximizing balanced score:
    mean of in-domain Top-1 accuracy and OOD rejection rate) to avoid test leakage.
  - Final metrics and 95% bootstrap confidence intervals (2,000 resamples) are
    computed strictly on the held-out `test` split.
  - Results are written to `data/benchmark_results.json`.
"""

import argparse
import json
import os
import random
import statistics
import time
from typing import Any, Dict, List, Optional, Tuple

import numpy as np

from core.retrieval import DEFAULT_DENSE_MODEL, FAQChatbot

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EVAL_DATASET_PATH = os.path.join(PROJECT_ROOT, "eval", "dataset.json")
BENCHMARK_OUT_PATH = os.path.join(PROJECT_ROOT, "data", "benchmark_results.json")

STRATEGY_LABELS = {
    "word": "Word TF-IDF",
    "char": "Char N-gram TF-IDF",
    "hybrid": "Hybrid (Word + Char)",
    "hybrid+dense": f"Hybrid + ONNX ({DEFAULT_DENSE_MODEL.split('/')[-1]})",
}


def load_eval_dataset(path: str = EVAL_DATASET_PATH) -> List[Dict[str, Any]]:
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def bootstrap_ci(values: List[float], n_boot: int = 2000, seed: int = 42) -> Dict[str, float]:
    """Computes mean and 95% percentile bootstrap confidence interval (in percentage points)."""
    if not values:
        return {"mean": 0.0, "ci_low": 0.0, "ci_high": 0.0}
    rng = random.Random(seed)
    n = len(values)
    means = []
    for _ in range(n_boot):
        sample = [values[rng.randrange(n)] for _ in range(n)]
        means.append(sum(sample) / n * 100.0)
    means.sort()
    lo_idx = int(0.025 * n_boot)
    hi_idx = min(n_boot - 1, int(0.975 * n_boot))
    return {
        "mean": round(sum(values) / n * 100.0, 1),
        "ci_low": round(means[lo_idx], 1),
        "ci_high": round(means[hi_idx], 1),
    }


def score_records(
    bot: FAQChatbot,
    records: List[Dict[str, Any]],
    strategy: str,
) -> List[Dict[str, Any]]:
    """Scores every record once for a strategy and captures top-3 IDs, score, and latency."""
    scored: List[Dict[str, Any]] = []
    for rec in records:
        q = rec["query"]
        t0 = time.perf_counter()
        prep = bot.preprocessor.preprocess(q)
        if not prep.strip():
            scored.append({**rec, "best_score": 0.0, "top_ids": [], "latency_ms": (time.perf_counter() - t0) * 1000.0})
            continue
        scores, _, raw_char, _ = bot.score_query(q, prep, strategy=strategy)
        best_score = float(np.max(scores)) if len(scores) else 0.0
        ranked = bot._rank_candidate_faqs(scores, top_n=4)
        if not ranked:
            ranked = bot._rank_candidate_faqs(raw_char, top_n=4)
        elif len(ranked) < 3:
            seen = {r["faq_id"] for r in ranked}
            for cand in bot._rank_candidate_faqs(raw_char, top_n=6):
                if cand["faq_id"] not in seen:
                    ranked.append(cand)
                    seen.add(cand["faq_id"])
                if len(ranked) >= 4:
                    break
        ms = (time.perf_counter() - t0) * 1000.0
        scored.append(
            {
                **rec,
                "best_score": best_score,
                "top_ids": [r["faq_id"] for r in ranked[:3]],
                "latency_ms": ms,
            }
        )
    return scored


def tune_threshold_on_train(train_scored: List[Dict[str, Any]]) -> float:
    """Grid-searches threshold on train split maximizing balanced accuracy = (Top-1 + OOD Rej) / 2."""
    in_dom = [r for r in train_scored if not r["is_ood"]]
    ood = [r for r in train_scored if r["is_ood"]]
    best_th = 0.25
    best_bal = -1.0

    for th in np.linspace(0.15, 0.85, 71):
        top1 = sum(1 for r in in_dom if r["best_score"] >= th and r["top_ids"] and r["top_ids"][0] == r["expected_id"]) / len(in_dom)
        rej = sum(1 for r in ood if r["best_score"] < th) / len(ood)
        bal = 0.5 * (top1 + rej)
        if bal > best_bal:
            best_bal = bal
            best_th = float(th)
    return round(best_th, 3)


def compute_metrics(scored: List[Dict[str, Any]], threshold: float) -> Dict[str, Any]:
    in_dom = [r for r in scored if not r["is_ood"]]
    ood = [r for r in scored if r["is_ood"]]
    typos = [r for r in in_dom if r["bucket"] == "typo"]

    top1_flags = [
        1.0 if (r["best_score"] >= threshold and r["top_ids"] and r["top_ids"][0] == r["expected_id"]) else 0.0
        for r in in_dom
    ]
    top3_flags = [1.0 if (r["expected_id"] in r["top_ids"][:3]) else 0.0 for r in in_dom]
    typo_flags = [1.0 if (r["expected_id"] in r["top_ids"][:3]) else 0.0 for r in typos]
    ood_flags = [1.0 if (r["best_score"] < threshold) else 0.0 for r in ood]

    t1 = bootstrap_ci(top1_flags)
    t3 = bootstrap_ci(top3_flags)
    ty = bootstrap_ci(typo_flags)
    orj = bootstrap_ci(ood_flags)

    lats = sorted(r["latency_ms"] for r in scored)
    p95_idx = min(len(lats) - 1, int(len(lats) * 0.95))
    balanced = round(0.5 * (t1["mean"] + orj["mean"]), 1)

    return {
        "threshold": threshold,
        "top1_accuracy": t1["mean"],
        "top1_ci95": [t1["ci_low"], t1["ci_high"]],
        "top3_recall": t3["mean"],
        "top3_ci95": [t3["ci_low"], t3["ci_high"]],
        "typo_recall_at3": ty["mean"],
        "typo_ci95": [ty["ci_low"], ty["ci_high"]],
        "ood_rejection_rate": orj["mean"],
        "ood_ci95": [orj["ci_low"], orj["ci_high"]],
        "balanced_accuracy": balanced,
        "p50_latency_ms": round(statistics.median(lats), 2),
        "p95_latency_ms": round(lats[p95_idx], 2),
    }


def run_ablation(
    include_dense: bool = True,
    save_json: bool = True,
    dataset_path: str = EVAL_DATASET_PATH,
    out_path: str = BENCHMARK_OUT_PATH,
) -> Dict[str, Any]:
    dataset = load_eval_dataset(dataset_path)
    train_set = [r for r in dataset if r["split"] == "train"]
    test_set = [r for r in dataset if r["split"] == "test"]

    bot = FAQChatbot()
    strategies = ["word", "char", "hybrid"]
    if include_dense:
        if bot.ensure_dense_index():
            strategies.append("hybrid+dense")
        else:
            print("WARNING: Dense ONNX retriever unavailable; running lexical/char/hybrid ablation only.")

    results: Dict[str, Any] = {
        "dataset": {
            "total_faqs": bot.get_total_count(),
            "total_variants": len(bot.indexed_variants),
            "categories": len(bot.get_categories()),
            "eval_total": len(dataset),
            "train_in_domain": sum(1 for r in train_set if not r["is_ood"]),
            "train_ood": sum(1 for r in train_set if r["is_ood"]),
            "test_in_domain": sum(1 for r in test_set if not r["is_ood"]),
            "test_ood": sum(1 for r in test_set if r["is_ood"]),
            "bootstrap_resamples": 2000,
            "dense_model": DEFAULT_DENSE_MODEL if "hybrid+dense" in strategies else None,
        },
        "strategies": {},
        "strategy_keys": {},
        "winner": None,
    }

    best_key = None
    best_bal = -1.0

    for key in strategies:
        label = STRATEGY_LABELS[key]
        train_scored = score_records(bot, train_set, key)
        th = tune_threshold_on_train(train_scored)
        test_scored = score_records(bot, test_set, key)
        metrics = compute_metrics(test_scored, th)

        results["strategies"][label] = metrics
        results["strategy_keys"][key] = label

        if metrics["balanced_accuracy"] > best_bal:
            best_bal = metrics["balanced_accuracy"]
            best_key = key

    results["winner"] = {
        "key": best_key,
        "label": STRATEGY_LABELS[best_key] if best_key else None,
        "balanced_accuracy": best_bal,
    }

    if save_json:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(results, f, indent=2)

    return results


def format_console_report(results: Dict[str, Any]) -> str:
    ds = results["dataset"]
    lines = [
        f"TechAssist Evaluation Ablation ({ds['total_faqs']} FAQs, {ds['total_variants']} variants)",
        f"Split: train={ds['train_in_domain']} in-domain / {ds['train_ood']} OOD | "
        f"held-out test={ds['test_in_domain']} in-domain / {ds['test_ood']} OOD | "
        f"bootstrap={ds['bootstrap_resamples']} resamples",
        "-" * 116,
        f"{'Strategy':<28} {'Th':>5} {'Top-1 (95% CI)':>19} {'Top-3 (95% CI)':>19} "
        f"{'OOD Rej (95% CI)':>19} {'Bal':>6} {'p50':>6} {'p95':>6}",
        "-" * 116,
    ]
    for name, m in results["strategies"].items():
        t1 = f"{m['top1_accuracy']:>4.1f}% [{m['top1_ci95'][0]:>4.1f},{m['top1_ci95'][1]:>4.1f}]"
        t3 = f"{m['top3_recall']:>4.1f}% [{m['top3_ci95'][0]:>4.1f},{m['top3_ci95'][1]:>4.1f}]"
        od = f"{m['ood_rejection_rate']:>4.1f}% [{m['ood_ci95'][0]:>4.1f},{m['ood_ci95'][1]:>4.1f}]"
        lines.append(
            f"{name:<28} {m['threshold']:>5.2f} {t1:>19} {t3:>19} {od:>19} "
            f"{m['balanced_accuracy']:>5.1f}% {m['p50_latency_ms']:>5.2f} {m['p95_latency_ms']:>5.2f}"
        )
    lines.append("-" * 116)
    if results.get("winner"):
        w = results["winner"]
        lines.append(f"Highest balanced accuracy on held-out test set: {w['label']} ({w['balanced_accuracy']:.1f}%)")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Run TechAssist retrieval ablation benchmark.")
    parser.add_argument("--no-dense", action="store_true", help="Skip ONNX dense retriever (lexical/char/hybrid only).")
    parser.add_argument("--no-save", action="store_true", help="Print results without overwriting data/benchmark_results.json.")
    args = parser.parse_args()

    res = run_ablation(include_dense=not args.no_dense, save_json=not args.no_save)
    print(format_console_report(res))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
