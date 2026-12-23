# Changelog

All notable changes to **TechAssist** are documented in this file.

## [0.1.0] - 2026-12-23
### Added
- **Package & CLI (`techassist`):** `pyproject.toml` with console script supporting `scan`, `scan --diff`, `check`, `check-file`, `decode`, `inspect`, `ask`, `benchmark`, and `serve`.
- **Read-Only Windows Collectors (`collectors/`):** Typed dataclasses for BugCheck Event ID 1001, `ipconfig /all` (IPv4, DNS, gateway), disk/SMART, `powercfg` battery XML, recent updates, and signed drivers, with graceful `"unavailable"` status and fixture tests.
- **YAML Rules & Diagnosis Engine (`rules/`, `core/decoder.py`, `core/wizards.py`):** 42 error signatures and 4 diagnostic trees validated against JSON Schemas in CI; ranked diagnosis engine with confidence, evidence, and snapshot corroboration.
- **Command Safety Stack (`core/inspector.py`, `core/paste_guard.py`, `core/blast_radius.py`):** Token-based inspector (shlex + PowerShell/CMD deobfuscation, unparseable = `CAUTION`), shared `rules/inspector_rules.json` for Python & TypeScript, Paste-Guard with safer alternatives, and read-only Blast Radius estimator.
- **Fix Scripts & Secret Redaction (`core/fix_scripts.py`, `core/redaction.py`):** Generated-only dry-run fix bundles with rollback scripts and SHA-256 receipts; HTML/Markdown report redaction masking secrets, API keys, emails, usernames, IPs, MACs, hostnames, and serial numbers.
- **Crash Time Machine (`core/crash_timeline.py`):** 10-minute pre-BugCheck timeline and minimal `PAGEDU64` / `MDMP` minidump header reader (bugcheck code + module list only).
- **Scan History & Diff (`core/scan_history.py`):** Saves snapshots to `~/.techassist/scans` and reports changes with `techassist scan --diff`.
- **GitHub Action (`action.yml`, `scripts/pr_scan.py`):** Scans `.sh`, `.ps1`, `.bat`, `Dockerfile`, workflows, and Markdown code fences on PRs; posts comments and optionally fails on `DANGEROUS`. Includes `examples/demo-repo/`.
- **Eval Harness (`eval/`):** 280-query realistic ablation (`word`, `char`, `hybrid`, `hybrid+dense` ONNX `bge-small-en-v1.5`) with bootstrap 95% CIs, 80+ adversarial evasion corpus + 20 white-box attacker evasions, 10 fixture-based diagnosis fault scenarios, and VM fault-injection docs/harness (never run on host).
- **Local FastAPI Service (`api/server.py`):** Loopback-only (`127.0.0.1`) API covering all diagnostic modules.
- **Web App (`/web`):** Next.js static export (`output: "export"`), Tailwind CSS, Framer Motion token-by-token Command Check, GitHub Pages deploy workflow, and `techassist serve`.
- **Demo Assets:** `Makefile` (`make demo`), `docs/DEMO.md`, and `docs/demo.gif`.
