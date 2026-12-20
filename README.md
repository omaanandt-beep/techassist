# TechAssist — Offline-First IT Diagnostic Copilot

![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)
![Streamlit](https://img.shields.io/badge/Streamlit-1.57%2B-FF4B4B?logo=streamlit&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-TF--IDF-F7931E?logo=scikit-learn&logoColor=white)
![Tests](https://img.shields.io/badge/pytest-34%20passed-22C55E?logo=pytest&logoColor=white)
![Mode](https://img.shields.io/badge/Privacy-100%25%20On--Device-0EA5E9)

**TechAssist** is a fast, privacy-first IT troubleshooting and diagnostics suite designed to help users solve Windows, networking, hardware, cybersecurity, developer, and gaming issues — **without cloud LLMs, API keys, or internet dependency**.

---

## Why TechAssist Instead of a Generic AI Chatbot?

| Challenge with Cloud AI | How TechAssist Solves It |
| :--- | :--- |
| Requires internet (useless when Wi-Fi is dead) | Runs **100% locally** on your machine with sub-10 ms responses |
| Can hallucinate fixes or risky shell commands | Answers strictly from **150+ verified solutions** and **safety-checks every command** |
| Dumps walls of text for complex failures | Offers **Paste-to-Diagnose error decoding** and **interactive Yes/No wizards** |
| Requires paid API keys & sends logs to the cloud | **Zero API cost**, zero telemetry, complete data privacy |

---

## Key Features

- **Hybrid Diagnostic Copilot** — natural-language search (English & Hinglish) with typo tolerance, multi-intent detection (handles two problems in one query), transparent match breakdown, interactive step-by-step checklists with progress tracking, and exportable incident reports.
- **Error Log & Stop Code Decoder** — paste Windows BSOD stop codes (`MEMORY_MANAGEMENT`, `IRQL_NOT_LESS_OR_EQUAL`, `CRITICAL_PROCESS_DIED`, etc.), Python tracebacks, Git conflicts, Docker errors, or DNS failures for instant diagnosis and fix steps.
- **Command Safety Inspector** — evaluates PowerShell, CMD, Git, and Bash commands before execution, flagging risky operations with a 4-tier verdict (`SAFE` · `ADMIN` · `CAUTION` · `DANGEROUS`).
- **Interactive Guided Diagnostic Wizards** — branching decision trees for common IT emergencies (Wi-Fi outage, 100% disk usage, laptop won't power on, random BSODs).
- **Knowledge Base & Live Custom Training** — browse and filter **150+ curated solutions** (700+ indexed phrasings across 11 domains) and add custom FAQs locally that hot-index immediately.
- **Session Analytics** — live resolution rate, average confidence, latency metrics, domain coverage chart, and query telemetry.

---

## Knowledge Domains

`Windows & BSOD` · `Developer & DevOps Tools` · `Gaming & GPU Performance` · `Internet & Wi-Fi` · `Laptop & PC Hardware` · `Cybersecurity` · `Passwords & Accounts` · `Files & Backups` · `Application Errors` · `Software & Updates` · `General IT Support`

---

## Tech Stack

- **Frontend / UI:** Streamlit with custom Obsidian dark theme (`config.toml`)
- **NLP & Retrieval:** NLTK, scikit-learn (Word + Character n-gram TF-IDF, Cosine Similarity)
- **Diagnostics:** Deterministic regex-based error decoder, rule-based command safety engine, state-machine wizards
- **Testing:** `pytest` (34 unit & integration tests)

---

## Quick Start

```bash
git clone https://github.com/omaanandt-beep/techassist-it-copilot.git
cd techassist-it-copilot

python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
streamlit run app.py
```

### Run Tests

```bash
python -m pytest -q
```

---

## Author

Built by **Om Tripathi** — CodeAlpha AI Internship Portfolio Project.
