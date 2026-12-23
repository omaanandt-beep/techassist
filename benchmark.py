"""Backwards-compatible benchmark entrypoint delegating to `eval.run_eval`."""

from eval.run_eval import format_console_report as format_report
from eval.run_eval import run_ablation


def run_benchmark(save_json: bool = True, include_dense: bool = False):
    """Runs the TechAssist retrieval evaluation ablation on `eval/dataset.json`."""
    return run_ablation(include_dense=include_dense, save_json=save_json)


if __name__ == "__main__":
    results = run_ablation(include_dense=True, save_json=True)
    print(format_report(results))
