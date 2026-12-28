"""
Minimal stdio MCP (Model Context Protocol) server for TechAssist (`core/mcp_server.py`).

Exposes read-only / text-analysis tools over JSON-RPC 2.0 on stdin/stdout:
  - check_command(command: str)
  - check_blob(blob: str)
  - decode_error(text: str)

Security invariant: NEVER executes any checked command.
"""

import json
import sys
from typing import Any, Dict, List

from core.decoder import rank_diagnoses
from core.inspector import inspect_command_safety
from core.paste_guard import analyze_paste_blob

TOOLS: List[Dict[str, Any]] = [
    {
        "name": "check_command",
        "description": "Analyze a single shell, PowerShell, CMD, or Git command for destructive/obfuscation risks. Never executes the command.",
        "inputSchema": {
            "type": "object",
            "properties": {"command": {"type": "string", "description": "Command string to inspect."}},
            "required": ["command"],
        },
    },
    {
        "name": "check_blob",
        "description": "Extract and inspect every command from a pasted Markdown or plain-text snippet (Paste-Guard). Never executes commands.",
        "inputSchema": {
            "type": "object",
            "properties": {"blob": {"type": "string", "description": "Multi-line text or Markdown snippet."}},
            "required": ["blob"],
        },
    },
    {
        "name": "decode_error",
        "description": "Deterministically decode a Windows BSOD, Git, Python, Docker, or DNS error into ranked diagnoses with fix steps.",
        "inputSchema": {
            "type": "object",
            "properties": {"text": {"type": "string", "description": "Raw error text or stop code."}},
            "required": ["text"],
        },
    },
]


def handle_tool_call(name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    if name == "check_command":
        return inspect_command_safety(str(arguments.get("command", "")))
    if name == "check_blob":
        return analyze_paste_blob(str(arguments.get("blob", "")))
    if name == "decode_error":
        return {"diagnoses": rank_diagnoses(str(arguments.get("text", "")), top_n=3)}
    raise ValueError(f"Unknown tool: {name}")


def handle_jsonrpc(req: Dict[str, Any]) -> Dict[str, Any]:
    req_id = req.get("id")
    method = req.get("method", "")
    params = req.get("params") or {}

    if method == "initialize":
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "serverInfo": {"name": "techassist-mcp", "version": "0.3.3"},
            },
        }
    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOLS}}
    if method == "tools/call":
        try:
            tool_name = params.get("name", "")
            args = params.get("arguments") or {}
            payload = handle_tool_call(tool_name, args)
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {"content": [{"type": "text", "text": json.dumps(payload, indent=2)}]},
            }
        except Exception as exc:
            return {
                "jsonrpc": "2.0",
                "id": req_id,
                "error": {"code": -32602, "message": str(exc)},
            }
    if method == "notifications/initialized":
        return {}
    return {
        "jsonrpc": "2.0",
        "id": req_id,
        "error": {"code": -32601, "message": f"Method not found: {method}"},
    }


def serve_stdio() -> int:
    for line in sys.stdin:
        raw = line.strip()
        if not raw:
            continue
        try:
            req = json.loads(raw)
        except json.JSONDecodeError as exc:
            resp = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": str(exc)}}
            sys.stdout.write(json.dumps(resp) + "\n")
            sys.stdout.flush()
            continue
        resp = handle_jsonrpc(req)
        if resp:
            sys.stdout.write(json.dumps(resp) + "\n")
            sys.stdout.flush()
    return 0
