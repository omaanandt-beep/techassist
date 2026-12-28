"""Tests for opt-in reversible shell hook installer (uses temp profiles only)."""

import os

from core.shell_hook import HOOK_END, HOOK_START, install_hook, uninstall_hook


def test_hook_install_backup_and_uninstall(tmp_path):
    profile = tmp_path / "profile.ps1"
    profile.write_text("# existing user config\nSet-Alias ll Get-ChildItem\n", encoding="utf-8")

    res = install_hook("powershell", profile_path=str(profile))
    assert res["status"] == "installed"
    assert res["backup"] and os.path.isfile(res["backup"])
    content = profile.read_text(encoding="utf-8")
    assert HOOK_START in content and HOOK_END in content
    assert "Set-Alias ll Get-ChildItem" in content

    # Idempotent reinstall
    res2 = install_hook("powershell", profile_path=str(profile))
    assert res2["status"] == "already_installed"

    # Clean uninstall preserves original user config
    res3 = uninstall_hook("powershell", profile_path=str(profile))
    assert res3["status"] == "uninstalled"
    after = profile.read_text(encoding="utf-8")
    assert HOOK_START not in after and HOOK_END not in after
    assert "Set-Alias ll Get-ChildItem" in after
