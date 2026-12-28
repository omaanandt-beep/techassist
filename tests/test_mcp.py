"""Tests for TechAssist stdio MCP server."""

import json

from core.mcp_server import handle_jsonrpc


def test_mcp_initialize_and_list_tools():
    init = handle_jsonrpc({"jsonrpc": "2.0", "id": 1, "method": "initialize"})
    assert init["result"]["serverInfo"]["name"] == "techassist-mcp"
    listed = handle_jsonrpc({"jsonrpc": "2.0", "id": 2, "method": "tools/list"})
    names = {t["name"] for t in listed["result"]["tools"]}
    assert names == {"check_command", "check_blob", "decode_error"}


def test_mcp_check_command_and_decode():
    r1 = handle_jsonrpc({
        "jsonrpc": "2.0",
        "id": 3,
        "method": "tools/call",
        "params": {"name": "check_command", "arguments": {"command": "rm -rf /tmp/x"}},
    })
    data1 = json.loads(r1["result"]["content"][0]["text"])
    assert data1["level"] == "DANGEROUS"

    r2 = handle_jsonrpc({
        "jsonrpc": "2.0",
        "id": 4,
        "method": "tools/call",
        "params": {"name": "decode_error", "arguments": {"text": "MEMORY_MANAGEMENT 0x0000001A"}},
    })
    data2 = json.loads(r2["result"]["content"][0]["text"])
    assert len(data2["diagnoses"]) >= 1
