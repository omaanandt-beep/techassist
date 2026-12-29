# Security Policy

## Scope & Safety Invariants

TechAssist is a **local-first, read-only** command safety linter and diagnostic helper. By design:
- **Never executes inspected commands:** CLI, MCP server, GitHub Action, and web studio only parse text.
- **Read-only host collectors:** System scan collectors never modify registry keys, services, network adapters, or files.
- **Fail-closed defaults:** Unparseable commands return `CAUTION` (never `SAFE`); unknown commands return `REVIEW`.
- **Zero cloud uploads:** Web analysis runs in the browser; optional `techassist serve` binds strictly to `127.0.0.1`.

## Reporting a Vulnerability

If you discover a security issue, command-inspection bypass (false-`SAFE`), or unintended data exposure:
1. **Please do not post exploitable details publicly** in a pull request or tweet before triage.
2. Open a **private security advisory** on GitHub:
   https://github.com/omaanandt-beep/techassist/security/advisories/new
3. Include:
   - Affected version (e.g., `v0.4.2`)
   - Exact input command (as text only — never execute destructive commands)
   - Expected verdict vs actual verdict

We aim to acknowledge reports within 7 days and document confirmed limitations transparently in `CHANGELOG.md` and `/benchmarks/`.
