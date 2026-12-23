"""Tests for the standalone CLI, eval ablation pipeline, and README metrics sync."""

import cli
from benchmark import run_benchmark
from scripts.update_readme_metrics import render_benchmark_block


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


def test_benchmark_ablation_schema_and_readme_render():
    summary = run_benchmark(save_json=False, include_dense=False)
    assert "strategies" in summary
    assert "Word TF-IDF" in summary["strategies"]
    assert "Char N-gram TF-IDF" in summary["strategies"]
    assert "Hybrid (Word + Char)" in summary["strategies"]
    assert summary["dataset"]["test_in_domain"] >= 140
    assert summary["dataset"]["test_ood"] >= 25

    block = render_benchmark_block(summary)
    assert "<!-- BENCHMARK_METRICS_START -->" in block
    assert "<!-- BENCHMARK_METRICS_END -->" in block
    assert "95% CI" in block
