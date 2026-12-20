"""Tests for the standalone CLI and retrieval benchmark suite."""

import cli
from benchmark import run_benchmark


def test_cli_decode_success(capsys):
    code = cli.main(["decode", "MEMORY_MANAGEMENT", "0x0000001A"])
    out = capsys.readouterr().out
    assert code == 0
    assert "MEMORY_MANAGEMENT" in out
    assert "Critical" in out


def test_cli_decode_miss_returns_nonzero(capsys):
    code = cli.main(["decode", "completely unrelated text xyz"])
    assert code == 1


def test_cli_inspect_dangerous_command(capsys):
    code = cli.main(["inspect", "rm -rf /tmp/demo"])
    out = capsys.readouterr().out
    assert code == 0
    assert "DANGEROUS" in out


def test_cli_ask_matches_faq(capsys):
    code = cli.main(["ask", "wi-fi connected no internet"])
    out = capsys.readouterr().out
    assert code == 0
    assert "MATCHED" in out


def test_benchmark_metrics_above_baseline():
    summary = run_benchmark(save_json=False)
    word = summary["strategies"]["Word TF-IDF Baseline"]
    hybrid = summary["strategies"]["TechAssist Hybrid"]

    assert hybrid["top1_accuracy"] >= word["top1_accuracy"]
    assert hybrid["top3_recall"] >= word["top3_recall"]
    assert hybrid["ood_rejection_rate"] > word["ood_rejection_rate"]
    assert hybrid["p95_latency_ms"] < 50.0
