"""
Generates the TechAssist README benchmark section directly from `data/benchmark_results.json`.

Usage:
    python scripts/update_readme_metrics.py          # updates README.md in place
    python scripts/update_readme_metrics.py --check  # exits non-zero if README.md is out of date (CI)
"""

import argparse
import json
import os
import re
import sys
from typing import Any, Dict

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BENCH_PATH = os.path.join(PROJECT_ROOT, "data", "benchmark_results.json")
README_PATH = os.path.join(PROJECT_ROOT, "README.md")

START_MARKER = "<!-- BENCHMARK_METRICS_START -->"
END_MARKER = "<!-- BENCHMARK_METRICS_END -->"


def render_benchmark_block(bench: Dict[str, Any]) -> str:
    ds = bench["dataset"]
    lines = [
        START_MARKER,
        f"Evaluated via `python -m eval.run_eval` on **{ds['total_faqs']} FAQs ({ds['total_variants']} indexed phrasings across {ds['categories']} domains)** "
        f"using **`eval/dataset.json`** ({ds['train_in_domain']} in-domain / {ds['train_ood']} OOD train split for threshold selection; "
        f"**{ds['test_in_domain']} in-domain / {ds['test_ood']} OOD held-out test split** with {ds['bootstrap_resamples']:,} bootstrap resamples for 95% CIs).",
        "",
        "| Strategy | Threshold | Top-1 Accuracy (95% CI) | Top-3 Recall (95% CI) | OOD Rejection (95% CI) | Balanced Acc | p50 ms | p95 ms |",
        "| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
    ]

    for name, m in bench["strategies"].items():
        t1 = f"{m['top1_accuracy']:.1f}% [{m['top1_ci95'][0]:.1f}, {m['top1_ci95'][1]:.1f}]"
        t3 = f"{m['top3_recall']:.1f}% [{m['top3_ci95'][0]:.1f}, {m['top3_ci95'][1]:.1f}]"
        od = f"{m['ood_rejection_rate']:.1f}% [{m['ood_ci95'][0]:.1f}, {m['ood_ci95'][1]:.1f}]"
        lines.append(
            f"| {name} | {m['threshold']:.2f} | {t1} | {t3} | {od} | {m['balanced_accuracy']:.1f}% | {m['p50_latency_ms']:.2f} | {m['p95_latency_ms']:.2f} |"
        )

    winner = bench.get("winner") or {}
    if winner.get("label"):
        lines.append("")
        lines.append(
            f"*Highest balanced accuracy on the held-out test split:* **{winner['label']}** "
            f"(`{winner['balanced_accuracy']:.1f}%`, configured as default strategy `{winner.get('key')}`)."
        )
    lines.append(END_MARKER)
    return "\n".join(lines)


def update_readme(check_only: bool = False) -> int:
    with open(BENCH_PATH, "r", encoding="utf-8") as bf:
        bench = json.load(bf)
    with open(README_PATH, "r", encoding="utf-8") as rf:
        readme = rf.read()

    if START_MARKER not in readme or END_MARKER not in readme:
        print(f"ERROR: Missing markers {START_MARKER} / {END_MARKER} in README.md", file=sys.stderr)
        return 1

    new_block = render_benchmark_block(bench)
    pattern = re.compile(re.escape(START_MARKER) + r".*?" + re.escape(END_MARKER), flags=re.DOTALL)
    updated = pattern.sub(lambda _: new_block, readme, count=1)

    if updated == readme:
        print("README benchmark metrics are up to date.")
        return 0

    if check_only:
        print("ERROR: README.md benchmark section is out of date. Run: python scripts/update_readme_metrics.py", file=sys.stderr)
        return 1

    with open(README_PATH, "w", encoding="utf-8") as rf:
        rf.write(updated)
    print("Updated README.md benchmark section from data/benchmark_results.json.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync README.md benchmark table from data/benchmark_results.json.")
    parser.add_argument("--check", action="store_true", help="Verify README is up to date without modifying it.")
    args = parser.parse_args()
    return update_readme(check_only=args.check)


if __name__ == "__main__":
    raise SystemExit(main())
