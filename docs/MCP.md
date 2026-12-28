# TechAssist MCP Server (`techassist mcp`)

TechAssist includes a stdio Model Context Protocol (MCP) server exposing 3 text-only safety & diagnostic tools:
- `check_command(command)` — inspect a single shell, PowerShell, CMD, or Git command
- `check_blob(blob)` — extract & inspect every command from pasted text/Markdown
- `decode_error(text)` — deterministically decode BSOD, Git, Python, Docker, or DNS errors

> **Safety invariant:** The MCP server never executes any checked command.

## Claude Code / Cursor / Antigravity Config

```json
{
  "mcpServers": {
    "techassist": {
      "command": "techassist",
      "args": ["mcp"]
    }
  }
}
```

## Pre-Exec Agent Hook Example (Python)

```python
import subprocess, sys
from core.inspector import inspect_command_safety

def pre_exec_guard(command: str) -> None:
    verdict = inspect_command_safety(command)
    if verdict["level"] == "DANGEROUS":
        print(f"BLOCKED [{verdict['level']}]: {verdict['recommendation']}", file=sys.stderr)
        raise SystemExit(2)
```
