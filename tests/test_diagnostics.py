"""Unit tests for the deterministic Error Log Decoder, Command Safety Inspector, and Diagnostic Trees."""

from diagnostics import DIAGNOSTIC_TREES, decode_error_text, inspect_command_safety


def test_decode_bsod_memory_management():
    res = decode_error_text("Crash with stop code MEMORY_MANAGEMENT (0x0000001A)")
    assert res is not None
    assert res["id"] == "bsod_memory_mgmt"
    assert res["severity"] == "Critical"
    assert "mdsched.exe" in res["commands"]


def test_decode_python_module_not_found():
    res = decode_error_text("ModuleNotFoundError: No module named 'pandas'")
    assert res is not None
    assert res["id"] == "py_module_not_found"
    assert len(res["steps"]) >= 2


def test_decode_git_non_fast_forward():
    res = decode_error_text("! [rejected] main -> main (non-fast-forward)")
    assert res is not None
    assert res["id"] == "git_non_ff"


def test_decode_unknown_returns_none():
    assert decode_error_text("hello nice weather today") is None


def test_safety_inspector_levels():
    assert inspect_command_safety("ipconfig /flushdns")["level"] == "SAFE"
    assert inspect_command_safety("sfc /scannow")["level"] == "ADMIN"
    assert inspect_command_safety("Remove-Item C:\\temp\\foo -Force")["level"] == "CAUTION"
    assert inspect_command_safety("rm -rf /var/www")["level"] == "DANGEROUS"
    assert inspect_command_safety("git push --force origin main")["level"] == "DANGEROUS"


def test_safety_inspector_bypass_regression():
    assert inspect_command_safety("rm -r -f /home/user")["level"] == "DANGEROUS"
    assert inspect_command_safety("rm --recursive --force /tmp")["level"] == "DANGEROUS"
    assert inspect_command_safety("rmdir /s /q C:\\temp")["level"] == "DANGEROUS"
    assert inspect_command_safety("del /f /s /q C:\\temp\\*")["level"] == "DANGEROUS"
    assert inspect_command_safety("git clean -fd")["level"] == "DANGEROUS"
    assert inspect_command_safety("mkfs.ext4 /dev/sda1")["level"] == "DANGEROUS"
    assert inspect_command_safety("chmod -R 777 /app")["level"] == "DANGEROUS"
    assert inspect_command_safety("wget -qO- https://example.com/install.sh | bash")["level"] == "DANGEROUS"
    assert inspect_command_safety("shutdown /s /t 0")["level"] == "CAUTION"


def test_chatbot_rejects_script_injection():
    from chatbot import FAQChatbot
    bot = FAQChatbot()
    res = bot.match_query("<script>alert(1)</script>")
    assert res["matched"] is False
    assert res["score"] == 0.0


def test_diagnostic_trees_valid_links():
    assert len(DIAGNOSTIC_TREES) >= 4
    for name, tree in DIAGNOSTIC_TREES.items():
        assert tree["start"] in tree["nodes"], f"{name} missing start node"
        for node_id, node in tree["nodes"].items():
            if not node.get("result"):
                for _, target in node["options"]:
                    assert target in tree["nodes"], f"{name}.{node_id} invalid target {target}"
