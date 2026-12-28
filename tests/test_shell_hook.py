"""Tests for opt-in reversible shell hook installer (uses temp profiles only)."""

import os

from core.shell_hook import HOOK_END, HOOK_START, install_hook, uninstall_hook


def test_hook_install_backup_and_uninstall_byte_for_byte_ps(tmp_path):
    profile = tmp_path / "profile.ps1"
    original = "# existing user config\nSet-Alias ll Get-ChildItem\n"
    profile.write_text(original, encoding="utf-8", newline="")

    res = install_hook("powershell", profile_path=str(profile))
    assert res["status"] == "installed"
    assert res["backup"] and os.path.isfile(res["backup"])
    content = profile.read_text(encoding="utf-8", newline="")
    assert HOOK_START in content and HOOK_END in content
    assert 'Set-PSReadLineKeyHandler -Chord "Enter"' in content
    assert "VERDICT:" in content and "DANGEROUS" in content

    # Idempotent reinstall
    res2 = install_hook("powershell", profile_path=str(profile))
    assert res2["status"] == "already_installed"

    # Byte-for-byte uninstall
    res3 = uninstall_hook("powershell", profile_path=str(profile))
    assert res3["status"] == "uninstalled"
    after = profile.read_text(encoding="utf-8", newline="")
    assert after == original


def test_hook_install_and_uninstall_byte_for_byte_bash_no_trailing_nl(tmp_path):
    profile = tmp_path / ".bashrc"
    original = "export PATH=$HOME/.local/bin:$PATH"
    profile.write_text(original, encoding="utf-8", newline="")

    res = install_hook("bash", profile_path=str(profile))
    assert res["status"] == "installed"
    content = profile.read_text(encoding="utf-8", newline="")
    assert "trap '_ta_preexec_guard' DEBUG" in content
    assert "shopt -s extdebug" in content

    res2 = uninstall_hook("bash", profile_path=str(profile))
    assert res2["status"] == "uninstalled"
    after = profile.read_text(encoding="utf-8", newline="")
    assert after == original
