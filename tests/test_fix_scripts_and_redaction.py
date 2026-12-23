"""Tests for generated-only dry-run fix scripts and secret-redacted report exports."""

from core.fix_scripts import generate_fix_bundle
from core.redaction import export_redacted_html, export_redacted_markdown


def test_fix_script_dry_run_default_and_receipt():
    bundle = generate_fix_bundle(
        title="Flush DNS",
        commands=["ipconfig /flushdns", "ipconfig /renew"],
        shell="powershell",
        rollback_commands=["Write-Host 'No rollback needed'"],
    )
    assert bundle["dry_run_default"] is True
    assert bundle["executed"] is False
    assert "$DryRun = -not $Execute" in bundle["fix_script"]
    assert bundle["rollback_script"]
    assert bundle["receipt"]["executed"] is False
    assert len(bundle["receipt"]["fix_script_sha256"]) == 64


def test_fix_script_bash_dry_run_default():
    bundle = generate_fix_bundle(
        title="Check disk",
        commands=["df -h"],
        shell="bash",
    )
    assert 'DRY_RUN="${DRY_RUN:-1}"' in bundle["fix_script"]
    assert bundle["executed"] is False


def test_redaction_strips_seeded_secrets():
    fake_openai = "sk-proj1234567890abcdefghijklmnop"
    fake_gh = "ghp_1234567890abcdefghijklmnopqrstuv"
    fake_aws = "AKIAIOSFODNN7EXAMPLE"
    fake_pwd = "SuperSecretPass99"
    fake_email = "alice.dev@example.com"
    fake_user = "AlicePrivate"

    sections = {
        "Logs": (
            f"OPENAI_API_KEY={fake_openai}\n"
            f"token={fake_gh}\n"
            f"aws={fake_aws}\n"
            f"password={fake_pwd}\n"
            f"user={fake_email}\n"
            f"path=C:\\Users\\{fake_user}\\Desktop\\app.py\n"
        )
    }

    md = export_redacted_markdown("Diagnostic Report", sections)
    html_rep = export_redacted_html("Diagnostic Report", sections)

    for rep in (md, html_rep):
        assert rep["total_redactions"] >= 6
        for secret in (fake_openai, fake_gh, fake_aws, fake_pwd, fake_email, fake_user):
            assert secret not in rep["content"], f"Secret leaked in {rep['format']}: {secret}"
