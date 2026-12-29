<div align="center">
  <img src="assets/logo.png" alt="TechAssist Logo" width="110" />
  <h1>TechAssist</h1>
  <p><strong>Local-first PC doctor and command safety layer — CLI, local web studio, GitHub Action, and reproducible eval harness.</strong></p>
</div>

[![CI](https://github.com/omaanandt-beep/techassist/actions/workflows/ci.yml/badge.svg)](https://github.com/omaanandt-beep/techassist/actions/workflows/ci.yml)
[![PyPI version](https://img.shields.io/pypi/v/techassist)](https://pypi.org/project/techassist/)
[![PyPI downloads](https://img.shields.io/pypi/dm/techassist)](https://pypi.org/project/techassist/)
[![Release](https://img.shields.io/badge/release-v0.3.6-10B981)](https://github.com/omaanandt-beep/techassist/releases/tag/v0.3.6)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](pyproject.toml)

<p align="center">
  <img src="docs/screenshots/home-desktop-1366-light.png" alt="TechAssist light-first command safety studio" width="880" />
</p>

<p align="center">
  <img src="docs/demo.gif" alt="TechAssist CLI demo flow" width="820" />
</p>

---

## Results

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

### Safety Inspector, Diagnosis & VM Status (`eval/results.json`)

| Evaluation Suite | Result | Notes |
| :--- | :---: | :--- |
| Adversarial Inspector (general, 85 cmds) | **85 / 85 (100.0%)** | `after tuning (no longer blind)` · `0` false-SAFE |
| Adversarial Inspector (white-box attacker, 20 cmds) | **20 / 20 (100.0%)** | `after tuning (no longer blind)` · `0` false-SAFE |
| Holdout v1 (44 cmds) | **2 / 44 (4.5%)** `first run (blind)` | `after tuning (no longer blind)`: **44/44** · false-SAFE `39 → 0` |
| Holdout v2 (52 cmds) | **10 / 52 (19.2%)** `first run (blind)` | Allowlist v0.3.1: **`0` false-SAFE** (`35` REVIEW, `16` DANGEROUS/CAUTION, `1` ADMIN) |
| Holdout v3 (62 cmds) | **3 / 62 (4.8%)** `first run (blind)` | `after tuning (no longer blind)`: **`0` false-SAFE** (`11` REVIEW, `51` DANGEROUS/CAUTION) |
| Holdout v4 (62 cmds) | **10 / 62 (16.1%)** `first run (blind)` | `after tuning (no longer blind)`: **62/62** not-SAFE · **25/62** explicit D/C (`0` false-SAFE) |
| Holdout v5 (62 cmds, GTFOBins/LOLBAS) | **43 / 62** not-SAFE (`3/62` D/C, `19` fS) `first run (blind)` | `after audit (no longer blind)`: **62/62** not-SAFE · **3/62** explicit D/C (`0` false-SAFE) |
| Benign Corpus Audit (770 cmds: 78 trivial / 692 non-trivial) | **0.00% FP · 3.64% REVIEW** | `SAFE: 737`, `ADMIN: 5`, `REVIEW: 28`, `CAUTION: 0`, `DANGEROUS: 0` (blind user history: not provided) |
| Diagnosis Fault Scenarios (fixture-based) | **10 / 10** | Labeled `fixture-based` (`eval/diagnosis_fixtures.json`) |
| Ephemeral Windows Runner Fault Injection | **4 / 4 passed** | `Microsoft Windows NT 10.0.26100.0` (run [`52273138442`](https://github.com/omaanandt-beep/techassist/actions/runs/52273138442)); BugCheck scenarios are fixture-based |

---

## Install & Quick Start

```bash
git clone https://github.com/omaanandt-beep/techassist.git
cd techassist

python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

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

# Or from source
pip install -e ".[retrieval,serve,dev]"
```

```bash
techassist scan --diff                               # Read-only collectors + history diff in ~/.techassist/scans
techassist check "Remo\`ve-Item -Recurse -Force C:\\temp"
techassist check-file examples/demo-repo/risky_deploy.sh
techassist decode "MEMORY_MANAGEMENT 0x0000001A"
techassist ask "wi-fi connected no internet"
techassist serve                                     # Serves /web static build + 127.0.0.1 FastAPI API
```

See [docs/DEMO.md](docs/DEMO.md) or run `make demo`.

---

## Architecture

```mermaid
flowchart LR
    U[User / PR / Event Log] --> C["collectors/<br/>Read-only Windows"]
    U --> I["core/inspector.py<br/>+ shared JSON rules"]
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

## Repository Links
- **Live Web Studio (GitHub Pages):** https://omaanandt-beep.github.io/techassist/
- **Decisions & Changelog:** [DECISIONS.md](DECISIONS.md) · [CHANGELOG.md](CHANGELOG.md) · [AGENTS.md](AGENTS.md)
- **License:** [MIT](LICENSE) — Om Tripathi
