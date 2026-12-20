<div align="center">
  <img src="assets/logo.png" alt="TechAssist Logo" width="120" />
  <h1>TechAssist — Offline-First IT Diagnostic Copilot</h1>
</div>

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20App-22C55E?logo=streamlit&logoColor=white)](https://techassist-it-copilot-ms2pjrygzd87h4bcldagfq.streamlit.app/)
[![CI](https://github.com/omaanandt-beep/techassist-it-copilot/actions/workflows/ci.yml/badge.svg)](https://github.com/omaanandt-beep/techassist-it-copilot/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
![Streamlit](https://img.shields.io/badge/Streamlit-1.57%2B-FF4B4B?logo=streamlit&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-Hybrid%20TF--IDF-F7931E?logo=scikit-learn&logoColor=white)
![Tests](https://img.shields.io/badge/pytest-41%20passed-22C55E?logo=pytest&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue.svg)

**TechAssist** is an **offline-first IT troubleshooting and diagnostics suite** available as both a **modern Streamlit web app** and a **standalone terminal CLI**. It solves Windows/BSOD crashes, networking failures, developer errors, and risky shell commands — with **zero cloud LLM APIs, zero hallucination, and sub-5 ms local latency**.

---

## Why TechAssist Instead of a Generic AI Chatbot?

| Limitation of Cloud AI Wrappers | TechAssist Approach |
| :--- | :--- |
| Requires internet (fails when Wi-Fi is down) | **Runs 100% locally** via Web UI or terminal CLI |
| Can hallucinate destructive commands | **4-tier Command Safety Inspector** (`SAFE` / `ADMIN` / `CAUTION` / `DANGEROUS`) |
| Slow LLM calls & API billing | **2.21 ms median latency**, zero API keys, zero telemetry |
| Walls of text for complex failures | **Paste-to-Diagnose Error Decoder** + **interactive Yes/No wizards** |

---

## Architecture

```mermaid
flowchart LR
    U[User Query / Error Log] --> D{Deterministic<br/>Error Decoder}
    D -- Exact Stop Code / Traceback --> R[Root Cause + Steps + Safe Commands]
    D -- Natural Language --> P[TextPreprocessor<br/>Unicode · Negations · Hinglish]
    P --> H[Hybrid Retriever<br/>Word 1-2 + Char 3-5 TF-IDF]
    H --> M[Multi-Intent Splitter<br/>+ Overlap Guard]
    M --> S[Command Safety Inspector]
    R --> S
    S --> O[Web UI / Terminal CLI<br/>Checklists · Incident Export]
```

---

## Reproducible Retrieval Benchmarks

Evaluated via `python benchmark.py` on **150 verified FAQs (701 indexed phrasings across 11 domains)** using **52 labeled in-domain queries** (exact, paraphrased, typo-heavy, and Hinglish) + **12 out-of-domain (OOD) queries**:

| Strategy | Top-1 Accuracy | Top-3 Recall | Typo R@3 | OOD Rejection | p50 Latency | p95 Latency |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| Word TF-IDF Baseline | 84.6% | 94.2% | 83.3% | 58.3% | 0.99 ms | 1.39 ms |
| Char N-gram Baseline | 88.5% | 100.0% | 100.0% | 91.7% | 1.38 ms | 2.23 ms |
| **TechAssist Hybrid** | **88.5%** | **100.0%** | **100.0%** | **91.7%** | **2.69 ms** | **3.63 ms** |

*Key engineering takeaway:* Combining word + character n-grams with the overlap guard raises **Out-of-Domain rejection by +33.4 percentage points** over standard word TF-IDF while delivering **100.0% Top-3 Recall and 100.0% Typo R@3** under **3.7 ms p95 latency**.

---

## Core Features

1. **Hybrid Diagnostic Copilot** — English & Hinglish search, multi-intent compound query splitting, reasoning trace with top-3 similarity bars, interactive checklists with progress tracking, and Markdown/JSON incident export.
2. **Paste-to-Diagnose Error Log Decoder** — deterministic signatures for Windows BSOD stop codes (`MEMORY_MANAGEMENT`, `IRQL_NOT_LESS_OR_EQUAL`, `CRITICAL_PROCESS_DIED`, `DPC_WATCHDOG_VIOLATION`, `WHEA_UNCORRECTABLE_ERROR`, etc.), Python tracebacks, Git conflicts, Docker errors, CUDA OOM, and DNS failures.
3. **Command Risk & Safety Inspector** — flags destructive flags (`rm -rf`, `git push --force`, `vssadmin delete shadows`, `Remove-Item -Force`, `curl | bash`) with plain-English explanations before you run them.
4. **Interactive Guided Diagnostic Wizards** — branching Yes/No decision trees for Wi-Fi outages, 100% disk usage, laptops not charging, and random BSODs.
5. **Live Custom Knowledge Injection (`Teach TechAssist`)** — add your own local FAQs that persist to disk and hot-rebuild the hybrid TF-IDF index immediately.
6. **Terminal CLI (`cli.py`)** — run diagnostics directly from PowerShell, CMD, or Bash without launching a browser.
7. **Session Analytics & Live Benchmarks** — real-time query telemetry, domain coverage chart, and reproducible benchmark visualizations.

---

## Quick Start

```bash
git clone https://github.com/omaanandt-beep/techassist-it-copilot.git
cd techassist-it-copilot

python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

### Launch Web App
```bash
streamlit run app.py
```

### Use Terminal CLI
```bash
python cli.py ask "wi-fi connected no internet"
python cli.py decode "MEMORY_MANAGEMENT 0x0000001A"
python cli.py inspect "rm -rf /tmp/build"
python cli.py benchmark
```

### Run Test Suite (41 tests)
```bash
python -m pytest -q
```

---

## Project Structure

```text
techassist-it-copilot/
├── .github/workflows/ci.yml   # Automated CI: compile, pytest, benchmark
├── .streamlit/config.toml     # Custom Obsidian dark theme tokens
├── data/
│   ├── faqs.json              # 150 verified FAQs (701 phrasings, 11 domains)
│   └── benchmark_results.json # Saved evaluation metrics
├── tests/                     # 39 unit & integration tests
├── app.py                     # 6-view Streamlit interface
├── chatbot.py                 # Hybrid Word + Char TF-IDF & custom FAQ engine
├── diagnostics.py             # Error decoder, safety inspector & decision trees
├── nlp_preprocessing.py       # Unicode, negation-safe, Hinglish NLP pipeline
├── cli.py                     # Standalone terminal interface
├── benchmark.py               # Reproducible retrieval evaluation suite
├── LICENSE                    # MIT License
└── requirements.txt
```

---

## Author

Built by **Om Tripathi** · Released under the [MIT License](LICENSE).
