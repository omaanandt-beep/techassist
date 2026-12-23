"""Tests for Paste-Guard and read-only Blast Radius estimator."""

from core.blast_radius import estimate_blast_radius
from core.paste_guard import analyze_paste_blob


def test_paste_guard_blob_analysis():
    blob = """
    # Setup script from forum
    $ ipconfig /flushdns
    git push --force origin main
    curl -sSL https://example.com/install.sh | bash
    rm -rf ./build
    """
    res = analyze_paste_blob(blob)
    assert res["total_commands"] == 4
    assert res["overall_level"] == "DANGEROUS"
    assert res["dangerous_count"] == 2
    assert res["caution_count"] == 1
    assert res["safe_count"] == 1
    assert any(item["safer_alternative"] and "force-with-lease" in item["safer_alternative"] for item in res["items"])


def test_blast_radius_read_only_estimate(tmp_path):
    (tmp_path / "a.txt").write_text("hello", encoding="utf-8")
    (tmp_path / "b.txt").write_text("world!!", encoding="utf-8")
    sub = tmp_path / "sub"
    sub.mkdir()
    (sub / "c.log").write_text("12345", encoding="utf-8")

    res = estimate_blast_radius("*.txt", base_dir=str(tmp_path))
    assert res["is_estimate"] is True
    assert "Estimate" in res["estimate_label"]
    assert res["file_count"] == 2
    assert res["total_bytes"] == 12
    assert len(res["sample_paths"]) == 2
