<div align="center">
  <img src="assets/logo.png" alt="TechAssist Logo" width="120" />
  <h1>TechAssist — Local-First IT Diagnostic Copilot</h1>
</div>

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20App-22C55E?logo=streamlit&logoColor=white)](https://techassist-it-copilot-ms2pjrygzd87h4bcldagfq.streamlit.app/)
[![CI](https://github.com/omaanandt-beep/techassist-it-copilot/actions/workflows/ci.yml/badge.svg)](https://github.com/omaanandt-beep/techassist-it-copilot/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![Streamlit](https://img.shields.io/badge/Streamlit-1.40%2B-FF4B4B?logo=streamlit&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue.svg)

**TechAssist** is a local-first IT troubleshooting and diagnostics suite provided as both a **Streamlit web app** and a **terminal CLI** (`techassist`). It retrieves grounded solutions from a curated knowledge base of 150 verified FAQs, decodes common stop codes and developer errors deterministically, inspects terminal commands for risky patterns, and walks users through branching diagnostic trees — with no external LLM API calls.

---

## Architecture

```mermaid
flowchart LR
    U[User Query / Error Log] --> D["core/decoder.py<br/>Error Signatures"]
    D -- Exact Match --> R[Root Cause + Steps]
    D -- Natural Language --> P["nlp_preprocessing.py<br/>Normalize · Negations · Hinglish"]
    P --> H["core/retrieval.py<br/>Word / Char / Hybrid / ONNX Dense"]
    H --> I["core/inspector.py<br/>4-Tier Safety Rules"]
    R --> I
    W["core/wizards.py<br/>Branching Decision Trees"] --> O[Streamlit UI / CLI]
    I --> O
```

---

## Retrieval Ablation & Benchmarks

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

Thresholds are selected on the `train` split only; reported metrics and 95% confidence intervals come from the held-out `test` split (`eval/dataset.json`). Re-generate this section with:

```bash
python -m eval.run_eval
python scripts/update_readme_metrics.py
```

---

## Features

1. **Diagnostic Copilot** — Pluggable retrieval (`word`, `char`, `hybrid`, `hybrid+dense` via ONNX `BAAI/bge-small-en-v1.5`), multi-intent clause splitting, reasoning trace with similarity bars, interactive checklists with progress bar, and Markdown/JSON export.
2. **Error Log & Stop Code Decoder** (`core/decoder.py`) — Deterministic signatures for Windows BSOD stop codes (`MEMORY_MANAGEMENT`, `IRQL_NOT_LESS_OR_EQUAL`, `CRITICAL_PROCESS_DIED`, `DPC_WATCHDOG_VIOLATION`, `WHEA_UNCORRECTABLE_ERROR`, etc.), Python tracebacks, Git errors, Docker errors, CUDA OOM, and DNS failures.
3. **Command Safety Inspector** (`core/inspector.py`) — Rule-based 4-tier verdict (`SAFE` / `ADMIN` / `CAUTION` / `DANGEROUS`) highlighting destructive flags and plain-English explanations before execution.
4. **Guided Diagnostic Wizards** (`core/wizards.py`) — Branching decision trees for Wi-Fi outages, 100% disk usage, laptops not charging, and random BSODs.
5. **Knowledge Base & Custom Entries** — Filterable catalog of 150 FAQs (701 indexed phrasings across 11 domains) with local custom FAQ persistence (`data/custom_faqs.json`).
6. **Terminal CLI** (`cli.py` / `techassist`) — Run diagnostics, error decoding, safety checks, and benchmarks from the command line.

---

## Installation & Usage

```bash
git clone https://github.com/omaanandt-beep/techassist-it-copilot.git
cd techassist-it-copilot

python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

pip install -e ".[dev,dense]"
```

### Web App
```bash
streamlit run app.py
```

### Terminal CLI
```bash
techassist ask "wi-fi connected no internet"
techassist decode "MEMORY_MANAGEMENT 0x0000001A"
techassist inspect "rm -rf /tmp/build"
techassist benchmark
```

### Tests & Verification
```bash
python -m pytest -q
python scripts/update_readme_metrics.py --check
```

---

## Project Structure

```text
techassist-it-copilot/
├── .github/workflows/ci.yml        # CI: compile, pytest, README metrics check
├── .streamlit/config.toml          # Theme configuration
├── assets/logo.png                 # Brand emblem
├── core/
│   ├── retrieval.py                # Word, char, hybrid, and ONNX dense retrieval
│   ├── decoder.py                  # Deterministic error log & stop-code decoder
│   ├── inspector.py                # 4-tier command safety rule engine
│   └── wizards.py                  # Branching diagnostic decision trees
├── eval/
│   ├── dataset.json                # 280 forum-style queries (train/test split)
│   └── run_eval.py                 # Ablation & bootstrap 95% CI runner
├── scripts/
│   └── update_readme_metrics.py    # Syncs README metrics from benchmark JSON
├── data/
│   ├── faqs.json                   # 150 verified FAQs (701 phrasings, 11 domains)
│   └── benchmark_results.json      # Measured evaluation output
├── tests/                          # Automated unit & integration tests
├── app.py                          # Streamlit web UI
├── cli.py                          # Console script entrypoint (`techassist`)
├── chatbot.py / diagnostics.py     # Backwards-compatible facades
├── benchmark.py                    # Backwards-compatible benchmark entrypoint
├── nlp_preprocessing.py            # Text normalization & Hinglish mappings
├── pyproject.toml                  # Package metadata & console script
└── LICENSE                         # MIT License
```

---

## Author

Built by **Om Tripathi** · Released under the [MIT License](LICENSE).
