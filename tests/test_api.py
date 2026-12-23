"""Integration tests for the localhost-only FastAPI layer."""

from fastapi.testclient import TestClient

from api.server import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["bind_policy"] == "127.0.0.1-only"
    assert body["signatures"] >= 40


def test_api_decode_and_wizards():
    r = client.post("/api/decode", json={"text": "Stop code MEMORY_MANAGEMENT 0x0000001A"})
    assert r.status_code == 200
    assert r.json()["diagnoses"][0]["id"] == "bsod_memory_mgmt"

    w = client.get("/api/wizards")
    assert w.status_code == 200
    assert w.json()["count"] >= 4


def test_api_inspect_and_paste_guard():
    r = client.post("/api/inspect", json={"command": "rm -r -f /tmp/x"})
    assert r.status_code == 200
    assert r.json()["level"] == "DANGEROUS"

    pg = client.post("/api/paste-guard", json={"blob": "ipconfig /flushdns\ngit push --force origin main"})
    assert pg.status_code == 200
    assert pg.json()["overall_level"] == "DANGEROUS"
    assert pg.json()["total_commands"] == 2


def test_api_blast_radius_and_fix_script():
    br = client.post("/api/blast-radius", json={"pattern": "pyproject.toml"})
    assert br.status_code == 200
    assert br.json()["is_estimate"] is True
    assert br.json()["file_count"] == 1

    fx = client.post("/api/fix-script", json={"title": "DNS", "commands": ["ipconfig /flushdns"]})
    assert fx.status_code == 200
    assert fx.json()["dry_run_default"] is True
    assert fx.json()["executed"] is False


def test_api_redact_report_and_crash_timeline():
    red = client.post(
        "/api/redact-report",
        json={"title": "T", "sections": {"Log": "password=MyPassword123"}, "format": "html"},
    )
    assert red.status_code == 200
    assert "MyPassword123" not in red.json()["content"]

    tl = client.post(
        "/api/crash-timeline",
        json={
            "bugcheck_timestamp": "2026-12-23T12:00:00+00:00",
            "events": [{"timestamp": "2026-12-23T11:58:00+00:00", "event_id": 41, "source": "KP", "message": "x"}],
        },
    )
    assert tl.status_code == 200
    assert tl.json()["timeline"]["event_count"] == 1


def test_api_collectors_snapshot():
    r = client.get("/api/collectors/snapshot")
    assert r.status_code == 200
    assert "bugchecks" in r.json()
    assert r.json()["bugchecks"]["read_only"] is True
