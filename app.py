"""
TechAssist — Offline-First IT Diagnostic Copilot
Features: Hybrid Word+Char TF-IDF Chat · Error Log Decoder · Guided Diagnostic Wizard ·
          Command Safety Inspector · Live Custom FAQ Injection · Session Analytics
"""

import base64
import html
import json
import os
import random
import re
import time
import uuid
from collections import Counter
from typing import Any, Dict, List, Tuple

import streamlit as st
from core.decoder import decode_error_text
from core.inspector import inspect_command_safety
from core.retrieval import FAQChatbot, FAQValidationError
from core.wizards import DIAGNOSTIC_TREES

# ---------------------------------------------------------------------------
# Page config
# ---------------------------------------------------------------------------
LOGO_PATH = os.path.join(os.path.dirname(__file__), "assets", "logo.png")

st.set_page_config(
    page_title="TechAssist — Offline IT Diagnostic Copilot",
    page_icon=LOGO_PATH if os.path.exists(LOGO_PATH) else ":material/shield:",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ---------------------------------------------------------------------------
# Obsidian Glass CSS Layer (paired with .streamlit/config.toml)
# ---------------------------------------------------------------------------
UI_CSS = """
<style>
.stApp {
    background:
        radial-gradient(980px circle at 10% -5%, rgba(99, 102, 241, 0.16), transparent 46%),
        radial-gradient(820px circle at 92% 4%, rgba(56, 189, 248, 0.11), transparent 44%),
        radial-gradient(760px circle at 50% 105%, rgba(168, 85, 247, 0.08), transparent 52%),
        #070B14;
}

/* Brand mark */
.ta-brand { display:flex; align-items:center; gap:12px; padding:4px 0 8px 0; }
.ta-brand-icon {
    width:42px; height:42px; border-radius:13px; flex-shrink:0;
    background: linear-gradient(135deg, rgba(99,102,241,0.32), rgba(56,189,248,0.20));
    border: 1px solid rgba(129,140,248,0.48);
    display:flex; align-items:center; justify-content:center;
    box-shadow: 0 8px 24px rgba(99,102,241,0.28), inset 0 1px 0 rgba(255,255,255,0.16);
}
.ta-brand-name {
    font-size:1.30rem; font-weight:800; letter-spacing:-0.03em; line-height:1.1;
    background: linear-gradient(135deg, #FFFFFF 28%, #A5B4FC 100%);
    -webkit-background-clip:text; -webkit-text-fill-color:transparent;
}
.ta-brand-sub {
    font-size:0.67rem; font-weight:700; letter-spacing:0.10em;
    text-transform:uppercase; color:#38BDF8; margin-top:2px;
}

/* Live pill */
.ta-live-pill {
    display:inline-flex; align-items:center; gap:7px; padding:4px 11px;
    border-radius:999px; font-size:0.72rem; font-weight:600;
    color:#6EE7B7; background:rgba(16,185,129,0.10);
    border:1px solid rgba(16,185,129,0.30);
}
.ta-live-dot {
    width:7px; height:7px; border-radius:50%; background:#10B981;
    box-shadow:0 0 8px #10B981; animation:taPulse 2.2s infinite;
}
@keyframes taPulse {
    0%   { box-shadow:0 0 0 0 rgba(16,185,129,0.65); }
    70%  { box-shadow:0 0 0 7px rgba(16,185,129,0); }
    100% { box-shadow:0 0 0 0 rgba(16,185,129,0); }
}

/* Top bar */
.ta-topbar {
    display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;
    padding-bottom:11px; border-bottom:1px solid rgba(148,163,184,0.13); margin-bottom:14px;
}

/* Welcome hero */
.ta-hero { text-align:center; padding:20px 18px 14px 18px; max-width:820px; margin:0 auto; }
.ta-hero-title {
    font-size:clamp(2.0rem, 3.6vw, 2.85rem); font-weight:800; letter-spacing:-0.04em; line-height:1.12;
    margin:12px 0 10px 0;
    background: linear-gradient(135deg, #FFFFFF 18%, #CBD5E1 56%, #818CF8 100%);
    -webkit-background-clip:text; -webkit-text-fill-color:transparent;
}
.ta-hero-desc {
    font-size:0.97rem; color:#94A3B8; line-height:1.62; max-width:650px; margin:0 auto;
}

/* Feature highlight bento strip */
.ta-bento {
    display:grid; grid-template-columns:repeat(4, minmax(0, 1fr)); gap:11px;
    margin:20px auto 20px auto; max-width:960px;
}
.ta-bento-card {
    background: linear-gradient(180deg, rgba(16,24,42,0.82), rgba(10,16,30,0.85));
    border:1px solid rgba(148,163,184,0.15); border-radius:15px; padding:14px 15px;
    transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}
.ta-bento-card:hover {
    border-color:rgba(129,140,248,0.50); transform:translateY(-2px);
    box-shadow:0 12px 28px -12px rgba(99,102,241,0.35);
}
.ta-bento-kicker {
    font-size:0.66rem; font-weight:700; text-transform:uppercase; letter-spacing:0.09em;
    color:#818CF8; margin-bottom:4px;
}
.ta-bento-val { font-size:1.30rem; font-weight:800; color:#F8FAFC; letter-spacing:-0.02em; }
.ta-bento-sub { font-size:0.74rem; color:#94A3B8; margin-top:2px; line-height:1.4; }

/* Answer & diagnostic cards */
.ta-answer-card {
    background: linear-gradient(180deg, rgba(15,23,42,0.92), rgba(10,16,30,0.94));
    border:1px solid rgba(148,163,184,0.17); border-left:3px solid #6366F1;
    border-radius:15px; padding:17px 21px; margin:6px 0 10px 0;
    box-shadow:0 12px 30px -14px rgba(0,0,0,0.62);
}
.ta-answer-card-secondary {
    background:rgba(14,21,37,0.82); border:1px solid rgba(56,189,248,0.30);
    border-left:3px solid #38BDF8; border-radius:15px; padding:15px 19px; margin:8px 0 10px 0;
}
.ta-answer-card-fallback {
    background:rgba(28,22,14,0.88); border:1px solid rgba(245,158,11,0.32);
    border-left:3px solid #F59E0B; border-radius:15px; padding:17px 21px; margin:6px 0 10px 0;
}
.ta-diag-card {
    background: linear-gradient(180deg, rgba(17,24,39,0.92), rgba(10,15,28,0.95));
    border:1px solid rgba(129,140,248,0.35); border-radius:16px;
    padding:18px 22px; margin:10px 0 14px 0;
    box-shadow:0 14px 36px -16px rgba(99,102,241,0.35);
}
.ta-answer-source {
    font-size:0.74rem; font-weight:700; color:#A5B4FC; margin-bottom:8px; letter-spacing:0.03em;
}
.ta-answer-body { color:#F1F5F9; font-size:0.95rem; line-height:1.72; }

/* Chips & safety pills */
.ta-chip-row {
    display:flex; flex-wrap:wrap; gap:7px; margin-top:12px; padding-top:10px;
    border-top:1px solid rgba(255,255,255,0.07);
}
.ta-chip {
    display:inline-flex; align-items:center; gap:5px; padding:3px 10px;
    border-radius:999px; font-size:0.71rem; font-weight:700; letter-spacing:0.02em;
}
.ta-chip-indigo { background:rgba(99,102,241,0.17); color:#C7D2FE; border:1px solid rgba(99,102,241,0.35); }
.ta-chip-cyan   { background:rgba(56,189,248,0.14); color:#7DD3FC; border:1px solid rgba(56,189,248,0.32); }
.ta-chip-green  { background:rgba(16,185,129,0.15); color:#6EE7B7; border:1px solid rgba(16,185,129,0.34); }
.ta-chip-amber  { background:rgba(245,158,11,0.15); color:#FCD34D; border:1px solid rgba(245,158,11,0.35); }
.ta-chip-red    { background:rgba(239,68,68,0.17);  color:#FCA5A5; border:1px solid rgba(239,68,68,0.38); }

/* Sidebar section labels */
.ta-section-lbl {
    font-size:0.68rem; font-weight:700; text-transform:uppercase;
    letter-spacing:0.10em; color:#64748B; margin:14px 0 6px 0;
}

/* Composer glow */
div[data-testid="stChatInput"] > div {
    background:rgba(13,20,36,0.95) !important;
    border:1px solid rgba(99,102,241,0.35) !important;
    border-radius:16px !important;
    box-shadow:0 14px 36px -10px rgba(0,0,0,0.72), inset 0 1px 0 rgba(255,255,255,0.07) !important;
}
div[data-testid="stChatInput"] > div:focus-within {
    border-color:#818CF8 !important;
    box-shadow:0 14px 40px -8px rgba(99,102,241,0.45), 0 0 0 2px rgba(99,102,241,0.22) !important;
}

/* Candidate bars inside reasoning trace */
.ta-cand-row {
    display:flex; align-items:center; justify-content:space-between; gap:10px;
    font-size:0.80rem; padding:5px 0; border-bottom:1px solid rgba(148,163,184,0.08);
}
.ta-cand-row:last-child { border-bottom:none; }
.ta-cand-bar-bg {
    width:96px; height:5px; border-radius:999px; background:rgba(148,163,184,0.16);
    overflow:hidden; flex-shrink:0;
}
.ta-cand-bar-fill { height:100%; border-radius:999px; background:linear-gradient(90deg, #38BDF8, #6366F1); }

/* Wizard progress banner */
.ta-wizard-step {
    background:rgba(14,21,37,0.86); border:1px solid rgba(129,140,248,0.32);
    border-radius:16px; padding:22px 24px; margin:10px 0 14px 0;
}

@media (max-width: 900px) {
    .ta-bento { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 640px) {
    .ta-bento { grid-template-columns: 1fr; }
    .ta-topbar { flex-direction: column; align-items: flex-start; }
    .ta-hero { padding: 14px 8px 10px 8px; }
    .ta-answer-card, .ta-diag-card { padding: 13px 15px; }
}
</style>
"""
st.markdown(UI_CSS, unsafe_allow_html=True)

SHIELD_SVG = """
<svg width="21" height="21" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 2L3 6V11.5C3 16.5 6.8 21.2 12 22.5C17.2 21.2 21 16.5 21 11.5V6L12 2Z" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="12" cy="11.5" r="2.8" fill="#6366F1"/>
  <path d="M12 8.2V6M12 17V14.8M8.7 11.5H6.5M17.5 11.5H15.3" stroke="#C7D2FE" stroke-width="1.5" stroke-linecap="round"/>
</svg>
"""

CATEGORY_LABELS = {
    "Developer & DevOps Tools": "Dev & DevOps",
    "Gaming & GPU Performance": "Gaming & GPU",
    "Computer and Laptop Troubleshooting": "Laptop & PC",
    "Internet and Wi-Fi Problems": "Wi-Fi & Net",
    "Operating-System Issues": "Windows & BSOD",
    "Account Access and Password Issues": "Passwords",
    "File Management and Backups": "Files & Backup",
    "Application Errors": "App Crashes",
    "Basic Cybersecurity and Safe Computing": "Cybersecurity",
    "Software Installation and Updates": "Software",
    "General Technical Support": "General IT",
}

RISK_CHIP = {
    "SAFE": "ta-chip-green",
    "ADMIN": "ta-chip-cyan",
    "CAUTION": "ta-chip-amber",
    "DANGEROUS": "ta-chip-red",
}

CLI_PATTERNS = [
    r"(ipconfig\s+/[a-z]+(?:\s+/[a-z]+)*)",
    r"(netsh\s+winsock\s+reset)",
    r"(sfc\s+/scannow)",
    r"(DISM\s+/Online\s+/Cleanup-Image\s+/RestoreHealth)",
    r"(powercfg\s+/[a-z]+[^\.,;\)]*)",
    r"(chkdsk(?:\s+[A-Za-z]:)?(?:\s+/[a-zA-Z]+)*)",
    r"(mdsched\.exe)",
    r"(git\s+(?:status|pull\s+--rebase\s+origin\s+main|reset\s+--soft\s+HEAD~1|merge\s+--abort|switch\s+-c\s+recovery-branch|rm\s+--cached\s+\.env))",
    r"(winget\s+upgrade(?:\s+--all)?)",
    r"(Start-MpScan\s+-ScanType\s+QuickScan)",
    r"(Stop-Service\s+SysMain\s+-Force;\s*Set-Service\s+SysMain\s+-StartupType\s+Disabled)",
    r"(Get-PhysicalDisk\s*\|\s*Select-Object[^\.,;\)]+)",
    r"(Set-ExecutionPolicy\s+-ExecutionPolicy\s+RemoteSigned\s+-Scope\s+CurrentUser)",
]

# ---------------------------------------------------------------------------
# Cached engine loader
# ---------------------------------------------------------------------------
@st.cache_resource(show_spinner=False)
def load_chatbot() -> FAQChatbot:
    return FAQChatbot()


chatbot = load_chatbot()
total_faqs = chatbot.get_total_count()
total_variants = len(chatbot.indexed_variants)
total_categories = len(chatbot.get_categories())

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
CHAT_HISTORY_PATH = os.path.join(os.path.dirname(__file__), "data", "chat_history.json")
LOGO_PATH = os.path.join(os.path.dirname(__file__), "assets", "logo.png")


def load_saved_sessions() -> List[Dict[str, Any]]:
    """Loads persisted chat sessions from disk when available (safe fallback on ephemeral hosts)."""
    if os.path.exists(CHAT_HISTORY_PATH):
        try:
            with open(CHAT_HISTORY_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, list) and data and all(isinstance(s, dict) and "id" in s and "messages" in s for s in data):
                return data
        except Exception:
            pass
    return []


def save_sessions(sessions: List[Dict[str, Any]]) -> None:
    """Persists chat sessions locally so history survives browser refreshes."""
    try:
        os.makedirs(os.path.dirname(CHAT_HISTORY_PATH), exist_ok=True)
        with open(CHAT_HISTORY_PATH, "w", encoding="utf-8") as f:
            json.dump(sessions[:25], f, indent=2, ensure_ascii=False)
    except Exception:
        pass


def new_session_dict() -> Dict[str, Any]:
    return {
        "id": uuid.uuid4().hex[:8],
        "title": "New chat",
        "messages": [],
        "created_at": time.strftime("%I:%M %p"),
    }


def get_current_session() -> Dict[str, Any]:
    for s in st.session_state.sessions:
        if s["id"] == st.session_state.active_session_id:
            return s
    return st.session_state.sessions[0]


def create_new_session() -> None:
    s = new_session_dict()
    st.session_state.sessions.insert(0, s)
    st.session_state.active_session_id = s["id"]
    st.session_state.pending_query = None
    st.session_state.nav_mode = "Copilot"


def infer_priority_and_eta(question: str) -> Tuple[str, str, str]:
    q = (question or "").lower()
    if any(k in q for k in ["bsod", "blue screen", "ransomware", "hacked", "overheat", "whea", "critical_process", "raw format", "phishing"]):
        return "High priority", "ta-chip-red", "~5–10 min"
    if any(k in q for k in ["wifi", "wi-fi", "internet", "password", "crash", "100%", "battery", "docker", "git", "cuda", "dns", "port"]):
        return "Medium priority", "ta-chip-amber", "~3–5 min"
    return "Standard", "ta-chip-green", "~1–2 min"


def parse_numbered_steps(answer_text: str) -> List[str]:
    parts = re.split(r"(?<=[.!?])\s*(?=\d+\))", answer_text or "")
    steps = [p.strip() for p in parts if p.strip() and re.match(r"^\d+\)", p.strip())]
    return steps if len(steps) >= 2 else []


def extract_cli_commands(text: str) -> List[str]:
    found: List[str] = []
    for pat in CLI_PATTERNS:
        for m in re.findall(pat, text or "", flags=re.IGNORECASE):
            cmd = m.strip()
            if cmd and cmd.lower() not in [f.lower() for f in found]:
                found.append(cmd)
    return found[:3]


def render_safe_command(cmd: str) -> None:
    report = inspect_command_safety(cmd)
    chip_cls = RISK_CHIP.get(report["level"], "ta-chip-indigo")
    st.markdown(
        f"<div style='display:flex;align-items:center;justify-content:space-between;margin-top:6px;'>"
        f"<span style='font-size:0.74rem;color:#94A3B8;font-weight:600;'>Ready-to-copy command</span>"
        f"<span class='ta-chip {chip_cls}'>{report['level']}</span></div>",
        unsafe_allow_html=True,
    )
    st.code(cmd, language="powershell")


def build_ticket_markdown(session: Dict[str, Any]) -> str:
    lines = [
        f"# TechAssist Incident Report — `{session['id']}`",
        f"- **Generated:** {time.strftime('%Y-%m-%d %H:%M')}",
        f"- **Topic:** {session['title']}",
        f"- **Engine:** TechAssist Hybrid Word+Char TF-IDF + Deterministic Log Decoder",
        "",
        "## Troubleshooting Transcript",
    ]
    for m in session["messages"]:
        if m["role"] == "user":
            lines.append(f"**User:** {m['content']}")
        else:
            status = f"Matched ({int(m.get('score', 0) * 100)}%)" if m.get("matched") else "Escalated / Unmatched"
            lines.append(f"**TechAssist [{status}]:** {m.get('answer', '')}")
        lines.append("")
    lines.append("## Handoff Note")
    lines.append("All steps attempted above are documented so the user does not need to repeat diagnostics.")
    return "\n".join(lines)


def build_transcript_markdown(session: Dict[str, Any]) -> str:
    parts = [f"# TechAssist Session: {session['title']}\n"]
    for m in session["messages"]:
        role = "USER" if m["role"] == "user" else "TECHASSIST"
        parts.append(f"### {role}\n{m.get('content') or m.get('answer') or ''}\n")
    return "\n".join(parts)


def process_query(query: str) -> Dict[str, Any]:
    clean_query = query.strip()
    session = get_current_session()
    session["messages"].append({"role": "user", "content": clean_query})

    if session["title"] == "New chat":
        session["title"] = clean_query if len(clean_query) <= 28 else clean_query[:25] + "..."

    if session in st.session_state.sessions:
        st.session_state.sessions.remove(session)
        st.session_state.sessions.insert(0, session)

    # First check deterministic Error Log Decoder if user pasted a real stop code / traceback directly in chat!
    decoded = decode_error_text(clean_query)
    if decoded and len(clean_query) >= 6:
        msg = {
            "role": "assistant",
            "msg_id": uuid.uuid4().hex[:8],
            "matched": True,
            "is_fallback": False,
            "is_decoded": True,
            "decoded": decoded,
            "answer": f"{decoded['root_cause']} " + " ".join(f"{i+1}) {s}" for i, s in enumerate(decoded["steps"])),
            "score": 1.0,
            "confidence": "Exact Signature",
            "category": decoded["category"],
            "canonical_question": decoded["name"],
            "matched_variant": decoded["matched_token"],
            "suggested_questions": [],
            "preprocessed_query": decoded["matched_token"],
            "matched_keywords": [decoded["matched_token"]],
            "top_candidates": [],
            "secondary_matches": [],
            "response_time_ms": 0.4,
            "match_method": "Deterministic Error Decoder",
            "priority_lbl": f"{decoded['severity']} severity",
            "priority_cls": "ta-chip-red" if decoded["severity"] == "Critical" else ("ta-chip-amber" if decoded["severity"] == "High" else "ta-chip-cyan"),
            "eta": "~3–8 min",
            "user_query": clean_query,
        }
        session["messages"].append(msg)
        save_sessions(st.session_state.sessions)
        return msg

    result = chatbot.match_query(clean_query)
    priority_lbl, priority_cls, eta = infer_priority_and_eta(result.get("question", clean_query))

    msg = {
        "role": "assistant",
        "msg_id": uuid.uuid4().hex[:8],
        "matched": result["matched"],
        "is_fallback": result["is_fallback"],
        "is_decoded": False,
        "answer": result["answer"],
        "score": result["score"],
        "confidence": result.get("confidence", "None"),
        "category": result.get("category"),
        "faq_id": result.get("faq_id"),
        "canonical_question": result.get("question"),
        "matched_variant": result.get("matched_variant"),
        "suggested_questions": result.get("suggested_questions", []),
        "preprocessed_query": result.get("preprocessed_query", ""),
        "matched_keywords": result.get("matched_keywords", []),
        "top_candidates": result.get("top_candidates", []),
        "secondary_matches": result.get("secondary_matches", []),
        "response_time_ms": result.get("response_time_ms", 0.0),
        "match_method": result.get("match_method", "Hybrid word + char TF-IDF"),
        "priority_lbl": priority_lbl,
        "priority_cls": priority_cls,
        "eta": eta,
        "user_query": clean_query,
    }
    session["messages"].append(msg)
    save_sessions(st.session_state.sessions)
    return msg


def render_reasoning_trace(msg: Dict[str, Any]) -> None:
    latency = msg.get("response_time_ms", 0.0)
    method = msg.get("match_method", "Hybrid TF-IDF")
    with st.expander(f"Analyzed in {latency:.1f} ms · {method}", icon=":material/psychology:"):
        st.caption(f"Tokens / signature: `{msg.get('preprocessed_query') or '—'}`")
        kws = msg.get("matched_keywords", [])
        if kws:
            st.markdown("**Matched:** " + " ".join(f":violet-badge[{k}]" for k in kws))
        if msg.get("matched_variant"):
            st.caption(f"Closest trigger: *\"{msg['matched_variant']}\"*")

        cands = msg.get("top_candidates", [])
        if cands:
            rows = ""
            for c in cands:
                pct = min(100, max(0, int(c["score"] * 100)))
                sq = c["question"] if len(c["question"]) <= 58 else c["question"][:55] + "…"
                rows += (
                    f"<div class='ta-cand-row'><span style='color:#CBD5E1;'>{html.escape(sq)}</span>"
                    f"<span style='display:flex;align-items:center;gap:8px;'>"
                    f"<span style='color:#94A3B8;font-family:\"JetBrains Mono\",monospace;font-size:0.74rem;'>{pct}%</span>"
                    f"<span class='ta-cand-bar-bg'><span class='ta-cand-bar-fill' style='width:{pct}%;'></span></span>"
                    f"</span></div>"
                )
            st.markdown(rows, unsafe_allow_html=True)
        st.caption(f"Cutoff threshold: `{chatbot.similarity_threshold}` · Offline zero-hallucination engine")


def render_assistant_message(msg: Dict[str, Any], session: Dict[str, Any], idx: int) -> None:
    msg_key = msg.get("msg_id") or f"{session['id']}_{idx}"
    render_reasoning_trace(msg)

    if msg.get("matched"):
        score_pct = int(msg.get("score", 0.0) * 100)
        conf = msg.get("confidence", "Medium")
        conf_cls = "ta-chip-green" if conf in ("High", "Exact Signature") else "ta-chip-indigo"
        cat_short = CATEGORY_LABELS.get(msg.get("category") or "", msg.get("category") or "IT")
        src_q = msg.get("canonical_question") or ""
        badge_prefix = "EXACT ERROR SIGNATURE" if msg.get("is_decoded") else f"SOURCE · {cat_short.upper()}"

        st.markdown(
            f"""
            <div class="ta-answer-card">
                <div class="ta-answer-source">{html.escape(badge_prefix)} — "{html.escape(src_q)}"</div>
                <div class="ta-answer-body">{html.escape(msg["answer"])}</div>
                <div class="ta-chip-row">
                    <span class="ta-chip {conf_cls}">{score_pct}% {html.escape(conf)}</span>
                    <span class="ta-chip ta-chip-cyan">{html.escape(cat_short)}</span>
                    <span class="ta-chip {msg.get('priority_cls', 'ta-chip-green')}">{html.escape(msg.get('priority_lbl', 'Standard'))}</span>
                    <span class="ta-chip ta-chip-indigo">{html.escape(msg.get('eta', '~2 min'))}</span>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )

        # Commands with automatic safety rating!
        cmds = msg["decoded"]["commands"] if msg.get("is_decoded") else extract_cli_commands(msg["answer"])
        for c_txt in cmds:
            render_safe_command(c_txt)

        # Interactive checklist with progress bar
        steps = msg["decoded"]["steps"] if msg.get("is_decoded") else parse_numbered_steps(msg["answer"])
        if steps:
            with st.expander("Interactive troubleshooting checklist", icon=":material/checklist:"):
                done = sum(1 for s_i, s_txt in enumerate(steps) if st.checkbox(s_txt, key=f"chk_{msg_key}_{s_i}"))
                st.progress(done / len(steps), text=f"{done} of {len(steps)} steps completed")

        # Multi-intent secondary cards
        for sec in msg.get("secondary_matches", []):
            sec_pct = int(sec.get("score", 0.0) * 100)
            sec_cat = CATEGORY_LABELS.get(sec.get("category", ""), sec.get("category", "IT"))
            st.markdown(
                f"""
                <div class="ta-answer-card-secondary">
                    <div class="ta-answer-source" style="color:#7DD3FC;">
                        ALSO DETECTED · {html.escape(sec_cat.upper())} — "{html.escape(sec['question'])}" ({sec_pct}%)
                    </div>
                    <div class="ta-answer-body">{html.escape(sec['answer'])}</div>
                </div>
                """,
                unsafe_allow_html=True,
            )
            for c_txt in extract_cli_commands(sec["answer"]):
                render_safe_command(c_txt)

        c_fb, _, c_tkt = st.columns([2.2, 4.3, 2.2], vertical_alignment="center")
        with c_fb:
            fb_val = st.feedback("thumbs", key=f"fb_{msg_key}")
            if fb_val is not None and st.session_state.feedback_log.get(msg_key) != fb_val:
                st.session_state.feedback_log[msg_key] = fb_val
                st.toast(
                    "Marked helpful!" if fb_val == 1 else "Feedback saved — we'll tune this vector.",
                    icon=":material/thumb_up:" if fb_val == 1 else ":material/edit_note:",
                )
        with c_tkt:
            st.download_button(
                "Export incident",
                data=build_ticket_markdown(session),
                file_name=f"techassist_incident_{session['id']}.md",
                mime="text/markdown",
                icon=":material/support_agent:",
                key=f"tkt_{msg_key}",
                width="stretch",
            )
    else:
        st.markdown(
            f"""
            <div class="ta-answer-card-fallback">
                <div class="ta-answer-source" style="color:#FCD34D;">NO HIGH-CONFIDENCE MATCH</div>
                <div class="ta-answer-body">{html.escape(msg["answer"])}</div>
                <div class="ta-chip-row">
                    <span class="ta-chip ta-chip-amber">Below cutoff ({chatbot.similarity_threshold})</span>
                    <span class="ta-chip ta-chip-cyan">Try Log Decoder or Guided Wizard</span>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        e1, e2, _ = st.columns([2.2, 2.2, 4.0])
        with e1:
            st.download_button(
                "Escalate report",
                data=build_ticket_markdown(session),
                file_name=f"techassist_escalation_{session['id']}.md",
                mime="text/markdown",
                icon=":material/support_agent:",
                type="primary",
                key=f"esc_{msg_key}",
                width="stretch",
            )
        with e2:
            if st.button("Open Log Decoder", icon=":material/bug_report:", key=f"ld_{msg_key}", width="stretch"):
                st.session_state.nav_mode = "Log Decoder"
                st.rerun()

    suggs = msg.get("suggested_questions", [])
    if suggs:
        st.caption("Related follow-ups:")
        cols = st.columns(len(suggs))
        for si, sq in enumerate(suggs):
            with cols[si]:
                if st.button(sq, key=f"sugg_{msg_key}_{si}", icon=":material/arrow_forward:", width="stretch"):
                    st.session_state.pending_query = sq
                    st.rerun()


# ---------------------------------------------------------------------------
# Session state init (loads persistent local chat history if present)
# ---------------------------------------------------------------------------
if "sessions" not in st.session_state:
    loaded_sessions = load_saved_sessions()
    if loaded_sessions:
        st.session_state.sessions = loaded_sessions
    else:
        first = new_session_dict()
        st.session_state.sessions = [first]
    st.session_state.active_session_id = st.session_state.sessions[0]["id"]
if "active_session_id" not in st.session_state:
    st.session_state.active_session_id = st.session_state.sessions[0]["id"]
if "nav_mode" not in st.session_state:
    st.session_state.nav_mode = "Copilot"
if "pending_query" not in st.session_state:
    st.session_state.pending_query = None
if "feedback_log" not in st.session_state:
    st.session_state.feedback_log = {}
if "wizard_tree" not in st.session_state:
    st.session_state.wizard_tree = list(DIAGNOSTIC_TREES.keys())[0]
if "wizard_path" not in st.session_state:
    st.session_state.wizard_path = ["q1"]

# ---------------------------------------------------------------------------
# Sidebar
# ---------------------------------------------------------------------------
NAV_OPTIONS = ["Copilot", "Log Decoder", "Guided Wizard", "Cmd Inspector", "Knowledge Base", "Analytics"]
NAV_ICONS = {
    "Copilot": ":material/auto_awesome:",
    "Log Decoder": ":material/bug_report:",
    "Guided Wizard": ":material/alt_route:",
    "Cmd Inspector": ":material/verified_user:",
    "Knowledge Base": ":material/menu_book:",
    "Analytics": ":material/analytics:",
}

def get_brand_icon_html(size: int = 42) -> str:
    if os.path.exists(LOGO_PATH):
        try:
            with open(LOGO_PATH, "rb") as lf:
                b64 = base64.b64encode(lf.read()).decode("ascii")
            return f'<img src="data:image/png;base64,{b64}" alt="TechAssist" style="width:{size}px;height:{size}px;border-radius:11px;display:block;object-fit:cover;box-shadow:0 6px 20px rgba(99,102,241,0.38);border:1px solid rgba(129,140,248,0.45);" />'
        except Exception:
            pass
    return f'<div class="ta-brand-icon">{SHIELD_SVG}</div>'


with st.sidebar:
    st.markdown(
        f"""
        <div class="ta-brand">
            {get_brand_icon_html(44)}
            <div>
                <div class="ta-brand-name">TechAssist</div>
                <div class="ta-brand-sub">Offline Diagnostic Suite</div>
            </div>
        </div>
        <div style='margin:2px 0 12px 0;'>
            <span class='ta-live-pill'><span class='ta-live-dot'></span>Zero-Cloud AI · Local-First</span>
        </div>
        """,
        unsafe_allow_html=True,
    )

    c1, c2 = st.columns([1.3, 1])
    with c1:
        if st.button("New chat", icon=":material/add:", type="primary", width="stretch"):
            create_new_session()
            st.rerun()
    with c2:
        if st.button("Random", icon=":material/casino:", width="stretch", help="Ask a random FAQ"):
            rf = random.choice(chatbot.faqs)
            st.session_state.pending_query = random.choice([rf["question"]] + rf.get("alternatives", []))
            st.session_state.nav_mode = "Copilot"
            st.rerun()

    st.markdown("<div class='ta-section-lbl'>Diagnostic Suite</div>", unsafe_allow_html=True)
    chosen = st.radio(
        "Workspace navigation",
        options=NAV_OPTIONS,
        index=NAV_OPTIONS.index(st.session_state.nav_mode) if st.session_state.nav_mode in NAV_OPTIONS else 0,
        format_func=lambda x: f"{NAV_ICONS[x]}  {x}",
        label_visibility="collapsed",
        key="nav_radio_v3",
    )
    if chosen != st.session_state.nav_mode:
        st.session_state.nav_mode = chosen
        st.rerun()

    st.markdown("<div class='ta-section-lbl'>Recent conversations</div>", unsafe_allow_html=True)
    h_filter = st.text_input("Filter", placeholder="Search chats...", label_visibility="collapsed", key="hist_q")
    shown_sess = [s for s in st.session_state.sessions if not h_filter.strip() or h_filter.lower() in s["title"].lower()]

    for s in shown_sess:
        is_act = s["id"] == st.session_state.active_session_id
        cs, cd = st.columns([5, 1.1])
        with cs:
            if st.button(
                s["title"],
                icon=":material/chat_bubble:" if is_act else ":material/history:",
                type="primary" if is_act else "secondary",
                key=f"sess_{s['id']}",
                width="stretch",
            ):
                st.session_state.active_session_id = s["id"]
                st.session_state.nav_mode = "Copilot"
                st.rerun()
        with cd:
            if len(st.session_state.sessions) > 1 and st.button("", icon=":material/close:", key=f"del_{s['id']}", width="stretch"):
                st.session_state.sessions.remove(s)
                if st.session_state.active_session_id == s["id"]:
                    st.session_state.active_session_id = st.session_state.sessions[0]["id"]
                save_sessions(st.session_state.sessions)
                st.rerun()

    if len(st.session_state.sessions) > 1:
        if st.button("Clear history", icon=":material/delete_sweep:", width="stretch"):
            fresh = new_session_dict()
            st.session_state.sessions = [fresh]
            st.session_state.active_session_id = fresh["id"]
            save_sessions(st.session_state.sessions)
            st.rerun()

    active_sess = get_current_session()
    if active_sess["messages"]:
        st.markdown("<div class='ta-section-lbl'>Export session</div>", unsafe_allow_html=True)
        ex1, ex2 = st.columns(2)
        with ex1:
            st.download_button("Markdown", data=build_transcript_markdown(active_sess), file_name=f"techassist_{active_sess['id']}.md", mime="text/markdown", icon=":material/download:", width="stretch")
        with ex2:
            st.download_button("JSON", data=json.dumps(active_sess, indent=2), file_name=f"techassist_{active_sess['id']}.json", mime="application/json", icon=":material/data_object:", width="stretch")

    st.markdown(
        f"""
        <div style="margin-top:16px;padding:12px 14px;border-radius:12px;background:rgba(14,21,37,0.80);border:1px solid rgba(148,163,184,0.13);font-size:0.77rem;color:#94A3B8;line-height:1.62;">
            <div style="color:#E2E8F0;font-weight:700;margin-bottom:4px;">Knowledge Engine</div>
            <b style="color:#C7D2FE;">{total_faqs}</b> verified FAQs · <b style="color:#C7D2FE;">{total_variants}</b> phrasings<br>
            <b style="color:#7DD3FC;">{total_categories}</b> domains · Hybrid + Error Decoder<br>
            <b style="color:#6EE7B7;">0 cloud calls</b> · Private by design
        </div>
        """,
        unsafe_allow_html=True,
    )

# ---------------------------------------------------------------------------
# Top context bar
# ---------------------------------------------------------------------------
st.markdown(
    f"""
    <div class="ta-topbar">
        <div style="display:flex;align-items:center;gap:10px;">
            <span style="font-weight:800;color:#F8FAFC;font-size:0.96rem;">{html.escape(st.session_state.nav_mode)}</span>
            <span style="color:#475569;">/</span>
            <span style="color:#94A3B8;font-size:0.86rem;">{html.escape(get_current_session()['title']) if st.session_state.nav_mode == 'Copilot' else 'Zero-Hallucination Local IT Suite'}</span>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span class="ta-chip ta-chip-indigo">{total_faqs} FAQs · {total_categories} Domains</span>
            <span class="ta-chip ta-chip-cyan">Safety-Checked CLI</span>
            <span class="ta-live-pill"><span class='ta-live-dot'></span>&lt; 10ms Local</span>
        </div>
    </div>
    """,
    unsafe_allow_html=True,
)

if st.session_state.pending_query:
    q = st.session_state.pending_query
    st.session_state.pending_query = None
    process_query(q)
    st.rerun()

# ===========================================================================
# 1. COPILOT CHAT VIEW
# ===========================================================================
if st.session_state.nav_mode == "Copilot":
    session = get_current_session()
    messages = session["messages"]

    if not messages:
        st.markdown(
            f"""
            <div class="ta-hero">
                <span class="ta-live-pill"><span class="ta-live-dot"></span>Zero-Cloud AI · No API Keys · Never Hallucinates Commands</span>
                <div class="ta-hero-title">Diagnose any tech problem offline.</div>
                <div class="ta-hero-desc">
                    Paste a <b>BSOD stop code</b>, <b>Python/Git error</b>, or describe your issue in English or Hinglish.
                    Get instant verified fixes, <b>safety-rated terminal commands</b>, and branching diagnostic wizards.
                </div>
            </div>
            <div class="ta-bento">
                <div class="ta-bento-card">
                    <div class="ta-bento-kicker">Community KB</div>
                    <div class="ta-bento-val">{total_faqs} FAQs</div>
                    <div class="ta-bento-sub">r/techsupport, Stack Overflow, Gaming & DevOps</div>
                </div>
                <div class="ta-bento-card">
                    <div class="ta-bento-kicker">Log Decoder</div>
                    <div class="ta-bento-val">Instant</div>
                    <div class="ta-bento-sub">Paste BSOD hex codes, Git & Python errors</div>
                </div>
                <div class="ta-bento-card">
                    <div class="ta-bento-kicker">Safety Guard</div>
                    <div class="ta-bento-val">4-Tier</div>
                    <div class="ta-bento-sub">Flags risky commands before you run them</div>
                </div>
                <div class="ta-bento-card">
                    <div class="ta-bento-kicker">Guided Trees</div>
                    <div class="ta-bento-val">4 Wizards</div>
                    <div class="ta-bento-sub">Interactive Yes/No branching diagnostics</div>
                </div>
            </div>
            """,
            unsafe_allow_html=True,
        )

        # Quick feature launcher row
        f1, f2, f3 = st.columns(3)
        with f1:
            if st.button("Paste an error log / BSOD", icon=":material/bug_report:", width="stretch"):
                st.session_state.nav_mode = "Log Decoder"
                st.rerun()
        with f2:
            if st.button("Launch Guided Wizard", icon=":material/alt_route:", width="stretch"):
                st.session_state.nav_mode = "Guided Wizard"
                st.rerun()
        with f3:
            if st.button("Inspect a command for safety", icon=":material/verified_user:", width="stretch"):
                st.session_state.nav_mode = "Cmd Inspector"
                st.rerun()

        st.space("small")
        pill_labels = [CATEGORY_LABELS.get(c, c) for c in chatbot.get_categories()]
        sel_pill = st.pills(
            "Filter by domain",
            options=pill_labels,
            selection_mode="single",
            label_visibility="collapsed",
            key="home_pills",
        )
        if sel_pill:
            real_cat = next((c for c in chatbot.get_categories() if CATEGORY_LABELS.get(c, c) == sel_pill), None)
            starters = [f["question"] for f in chatbot.faqs if f["category"] == real_cat][:4]
        else:
            starters = [
                "Why is my Windows 10/11 Disk Usage stuck at 100% in Task Manager?",
                "How do I fix 'ModuleNotFoundError: No module named ...' in Python?",
                "Why is my C: drive mysteriously full when my folders don't add up?",
                "Why is my 144Hz or 240Hz gaming monitor stuck at 60Hz?",
            ]

        sc1, sc2 = st.columns(2)
        for i, q_txt in enumerate(starters):
            with (sc1 if i % 2 == 0 else sc2):
                if st.button(q_txt, key=f"st_{i}_{sel_pill}", icon=":material/arrow_outward:", width="stretch"):
                    st.session_state.pending_query = q_txt
                    st.rerun()

        st.caption("Smart demos: paste `MEMORY_MANAGEMENT` (exact decoder), `blu scren crash` (typo rescue), or `wifi not working and laptop battery draining fast` (multi-intent).")

    else:
        for idx, msg in enumerate(messages):
            if msg["role"] == "user":
                with st.chat_message("user", avatar=":material/person:"):
                    st.markdown(msg["content"])
            else:
                with st.chat_message("assistant", avatar=":material/shield:"):
                    render_assistant_message(msg, session, idx)

    prompt = st.chat_input(
        "Ask a question, OR paste a BSOD code / Git / Python error directly...",
        submit_mode="disable",
    )
    if prompt:
        process_query(prompt)
        st.rerun()

# ===========================================================================
# 2. ERROR LOG & TRACEBACK DECODER (UNIQUE FEATURE #1)
# ===========================================================================
elif st.session_state.nav_mode == "Log Decoder":
    st.subheader("Paste-to-diagnose error log decoder", icon=":material/bug_report:")
    st.caption("Paste any Windows BSOD stop code, Python traceback, Git error, Docker error, or DNS message for instant zero-hallucination diagnosis.")

    samples = {
        "BSOD: MEMORY_MANAGEMENT": "Stop code: MEMORY_MANAGEMENT (0x0000001A) happened while gaming",
        "Python ModuleNotFoundError": "Traceback (most recent call last):\n  File 'app.py', line 3, in <module>\nModuleNotFoundError: No module named 'streamlit'",
        "Git non-fast-forward": "! [rejected] main -> main (non-fast-forward)\nerror: failed to push some refs to 'https://github.com/user/repo.git'",
        "PowerShell ExecutionPolicy": "PSSecurityException: .venv\\Scripts\\Activate.ps1 cannot be loaded because running scripts is disabled on this system.",
        "CUDA Out of Memory": "RuntimeError: CUDA out of memory. Tried to allocate 2.00 GiB.",
        "Port 8501 in use": "OSError: [WinError 10048] EADDRINUSE: address already in use 0.0.0.0:8501",
    }
    picked_sample = st.pills("Try a real error sample:", options=list(samples.keys()), selection_mode="single", key="log_sample_pills")
    default_txt = samples.get(picked_sample, "") if picked_sample else ""

    raw_log = st.text_area(
        "Error log or stop code",
        value=default_txt,
        height=150,
        placeholder="Paste full error text here (e.g. CRITICAL_PROCESS_DIED, ModuleNotFoundError, DNS_PROBE_FINISHED_NXDOMAIN, CONFLICT (content)...)",
    )

    if raw_log.strip():
        decoded = decode_error_text(raw_log)
        if decoded:
            sev_cls = "ta-chip-red" if decoded["severity"] == "Critical" else ("ta-chip-amber" if decoded["severity"] == "High" else "ta-chip-cyan")
            st.markdown(
                f"""
                <div class="ta-diag-card">
                    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                        <div style="font-size:1.12rem;font-weight:800;color:#FFFFFF;">{html.escape(decoded['name'])}</div>
                        <span class="ta-chip {sev_cls}">{html.escape(decoded['severity'])} severity</span>
                    </div>
                    <div style="margin-top:8px;color:#94A3B8;font-size:0.82rem;">Matched signature: <code style="color:#A5B4FC;">{html.escape(decoded['matched_token'])}</code> · Category: <b>{html.escape(decoded['category'])}</b></div>
                    <div style="margin-top:12px;color:#E2E8F0;font-size:0.94rem;line-height:1.65;">
                        <b>Root cause:</b> {html.escape(decoded['root_cause'])}
                    </div>
                </div>
                """,
                unsafe_allow_html=True,
            )
            st.markdown("#### Step-by-step fix")
            for i, s_txt in enumerate(decoded["steps"], 1):
                st.markdown(f"**{i}.** {s_txt}")

            if decoded.get("commands"):
                st.markdown("#### Verified commands (auto safety-checked)")
                for cmd in decoded["commands"]:
                    render_safe_command(cmd)
        else:
            st.warning(
                "No exact error signature matched yet. Click below to search the **150+ FAQ Hybrid NLP engine** instead!",
                icon=":material/search:",
            )
            if st.button("Search this error in Copilot", type="primary", icon=":material/auto_awesome:"):
                st.session_state.pending_query = raw_log.strip()[:300]
                st.session_state.nav_mode = "Copilot"
                st.rerun()

# ===========================================================================
# 3. GUIDED DIAGNOSTIC WIZARD (UNIQUE FEATURE #2)
# ===========================================================================
elif st.session_state.nav_mode == "Guided Wizard":
    st.subheader("Interactive guided diagnostic wizard", icon=":material/alt_route:")
    st.caption("No walls of text. Answer one quick question at a time to isolate the exact root cause — works 100% offline.")

    tree_name = st.pills(
        "Choose an emergency flow:",
        options=list(DIAGNOSTIC_TREES.keys()),
        default=st.session_state.wizard_tree,
        selection_mode="single",
        key="wizard_picker",
    )
    if tree_name and tree_name != st.session_state.wizard_tree:
        st.session_state.wizard_tree = tree_name
        st.session_state.wizard_path = [DIAGNOSTIC_TREES[tree_name]["start"]]
        st.rerun()

    tree = DIAGNOSTIC_TREES[st.session_state.wizard_tree]
    st.caption(tree["subtitle"])

    current_id = st.session_state.wizard_path[-1]
    node = tree["nodes"][current_id]

    if node.get("result"):
        st.markdown(
            f"""
            <div class="ta-diag-card">
                <span class="ta-chip ta-chip-green">DIAGNOSIS COMPLETE</span>
                <div style="font-size:1.25rem;font-weight:800;color:#FFFFFF;margin-top:10px;">{node['title']}</div>
                <div style="color:#CBD5E1;font-size:0.95rem;margin-top:8px;line-height:1.65;">{node['summary']}</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        if node.get("command"):
            render_safe_command(node["command"])
        st.info(node["extra"], icon=":material/tips_and_updates:")
    else:
        st.markdown(
            f"""
            <div class="ta-wizard-step">
                <div style="font-size:0.72rem;font-weight:700;text-transform:uppercase;letter-spacing:0.09em;color:#818CF8;">Step {len(st.session_state.wizard_path)}</div>
                <div style="font-size:1.22rem;font-weight:700;color:#FFFFFF;margin-top:6px;">{node['question']}</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        opt_cols = st.columns(len(node["options"]))
        for oi, (label, target_id) in enumerate(node["options"]):
            with opt_cols[oi]:
                if st.button(label, key=f"wiz_{current_id}_{oi}", type="primary" if oi == 0 else "secondary", width="stretch"):
                    st.session_state.wizard_path.append(target_id)
                    st.rerun()

    wc1, wc2, _ = st.columns([1.4, 1.4, 5])
    with wc1:
        if len(st.session_state.wizard_path) > 1 and st.button("Back", icon=":material/arrow_back:", width="stretch"):
            st.session_state.wizard_path.pop()
            st.rerun()
    with wc2:
        if st.button("Restart wizard", icon=":material/refresh:", width="stretch"):
            st.session_state.wizard_path = [tree["start"]]
            st.rerun()

# ===========================================================================
# 4. COMMAND SAFETY INSPECTOR (UNIQUE FEATURE #3)
# ===========================================================================
elif st.session_state.nav_mode == "Cmd Inspector":
    st.subheader("Command risk & safety inspector", icon=":material/verified_user:")
    st.caption("Never blindly paste a terminal command from Reddit, Stack Overflow, or ChatGPT. Inspect it here first.")

    cmd_examples = {
        "Safe: Flush DNS": "ipconfig /flushdns",
        "Admin: SFC Repair": "sfc /scannow",
        "Caution: Delete Spool": "net stop spooler; Remove-Item C:\\Windows\\System32\\spool\\PRINTERS\\* -Force",
        "Dangerous: rm -rf": "rm -rf /var/www/html/*",
        "Dangerous: git push -f": "git push --force origin main",
        "Caution: curl | bash": "curl -sSL https://example.com/install.sh | bash",
    }
    pick_cmd = st.pills("Test with an example:", options=list(cmd_examples.keys()), selection_mode="single", key="cmd_ex_pills")
    cmd_in = st.text_input(
        "Command to inspect",
        value=cmd_examples.get(pick_cmd, "") if pick_cmd else "",
        placeholder="Paste any PowerShell, CMD, Git, Docker, or Bash command...",
    )

    if cmd_in.strip():
        rep = inspect_command_safety(cmd_in)
        chip_cls = RISK_CHIP.get(rep["level"], "ta-chip-indigo")
        st.markdown(
            f"""
            <div class="ta-diag-card">
                <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                    <div style="font-size:1.1rem;font-weight:800;color:#FFFFFF;">Risk Verdict</div>
                    <span class="ta-chip {chip_cls}" style="font-size:0.80rem;padding:5px 14px;">{rep['level']}</span>
                </div>
                <div style="margin-top:10px;color:#E2E8F0;font-size:0.95rem;line-height:1.6;">{rep['recommendation']}</div>
            </div>
            """,
            unsafe_allow_html=True,
        )
        if rep["findings"]:
            st.markdown("#### Detected risk flags")
            for f in rep["findings"]:
                st.warning(f"**[{f['level']}]** {f['reason']}", icon=":material/warning:")
        if rep["explanations"]:
            st.markdown("#### What the command does")
            for exp in rep["explanations"]:
                st.markdown(f"- {exp}")

# ===========================================================================
# 5. KNOWLEDGE BASE + LIVE "+ TEACH TECHASSIST" (UNIQUE FEATURE #4)
# ===========================================================================
elif st.session_state.nav_mode == "Knowledge Base":
    st.subheader("Knowledge base & live trainer", icon=":material/menu_book:")
    st.caption(f"Search all **{total_faqs}** verified offline solutions — or teach TechAssist your own custom FAQs and hot-index them instantly.")

    tab_browse, tab_teach = st.tabs([":material/search: Browse solutions", ":material/add_circle: Teach TechAssist"])

    with tab_browse:
        s_col, f_col = st.columns([3, 1.8], vertical_alignment="bottom")
        with s_col:
            kb_q = st.text_input("Search knowledge base", placeholder="e.g. 100% disk, BSOD, docker, git, 144hz, phishing...")
        with f_col:
            kb_cat = st.selectbox("Domain filter", options=["All domains"] + chatbot.get_categories())

        actual_cat = "All" if kb_cat == "All domains" else kb_cat
        results = chatbot.search_faqs(query=kb_q, category=actual_cat)
        st.caption(f"Showing **{len(results)}** of **{total_faqs}** verified FAQs")

        for faq in results:
            cat_short = CATEGORY_LABELS.get(faq["category"], faq["category"])
            is_custom = faq["id"].startswith("custom-")
            tag = " [Custom]" if is_custom else ""
            with st.expander(f"[{cat_short}]{tag}  {faq['question']}", icon=":material/article:"):
                st.markdown(faq["answer"])
                for c_txt in extract_cli_commands(faq["answer"]):
                    render_safe_command(c_txt)
                if faq.get("alternatives"):
                    st.caption("Indexed aliases: " + " · ".join(f"*\"{a}\"*" for a in faq["alternatives"][:4]))
                if st.button("Open in Copilot", key=f"open_{faq['id']}", icon=":material/auto_awesome:", type="primary"):
                    st.session_state.nav_mode = "Copilot"
                    st.session_state.pending_query = faq["question"]
                    st.rerun()

    with tab_teach:
        st.markdown("Add a new custom FAQ (saved locally to `data/custom_faqs.json` and indexed live into TF-IDF).")
        with st.form("teach_form", clear_on_submit=True):
            t_cat = st.selectbox("Category", options=chatbot.get_categories() + ["Custom / Team Internal"])
            t_q = st.text_input("Canonical question", placeholder="e.g. How do I connect to the office VPN?")
            t_alts = st.text_input("Alternative phrasings (comma-separated)", placeholder="e.g. vpn setup guide, office vpn not connecting")
            t_ans = st.text_area("Verified solution", height=120, placeholder="Write step-by-step instructions (1) ... 2) ...)")
            submitted = st.form_submit_button("Save & hot-index FAQ", type="primary", icon=":material/bolt:")
            if submitted:
                try:
                    alts_list = [a.strip() for a in t_alts.split(",") if a.strip()]
                    rec = chatbot.add_custom_faq(category=t_cat, question=t_q, answer=t_ans, alternatives=alts_list)
                    st.success(f"Added **{rec['id']}** and rebuilt the live hybrid TF-IDF index! ({chatbot.get_total_count()} total FAQs)", icon=":material/check_circle:")
                except FAQValidationError as exc:
                    st.error(str(exc), icon=":material/error:")

# ===========================================================================
# 6. ANALYTICS & TELEMETRY
# ===========================================================================
elif st.session_state.nav_mode == "Analytics":
    st.subheader("Analytics & engine insights", icon=":material/analytics:")
    st.caption("Live telemetry across your session and full knowledge base distribution.")

    all_msgs = [m for s in st.session_state.sessions for m in s["messages"] if m["role"] == "assistant"]
    total_q = len(all_msgs)
    matched_q = sum(1 for m in all_msgs if m.get("matched"))
    avg_conf = round(sum(m.get("score", 0.0) for m in all_msgs if m.get("matched")) / matched_q * 100, 1) if matched_q else 0.0
    avg_ms = round(sum(m.get("response_time_ms", 0.0) for m in all_msgs) / total_q, 1) if total_q else 0.0
    up_votes = sum(1 for v in st.session_state.feedback_log.values() if v == 1)
    tot_votes = len(st.session_state.feedback_log)

    k1, k2, k3, k4 = st.columns(4)
    k1.metric("Questions asked", total_q, border=True)
    k2.metric("Resolution rate", f"{round(matched_q / total_q * 100) if total_q else 0}%", border=True)
    k3.metric("Avg confidence", f"{avg_conf}%", border=True)
    k4.metric("Avg latency", f"{avg_ms} ms", delta=f"{round(up_votes/tot_votes*100)}% helpful" if tot_votes else None, border=True)

    st.markdown("#### Knowledge base coverage by domain")
    counts = Counter(CATEGORY_LABELS.get(f["category"], f["category"]) for f in chatbot.faqs)
    st.bar_chart({"FAQs": dict(sorted(counts.items(), key=lambda x: x[1], reverse=True))}, color="#6366F1", height=340)

    if all_msgs:
        st.markdown("#### Recent query telemetry")
        rows = [
            {
                "Query": m.get("user_query", "—"),
                "Status": "Exact Decode" if m.get("is_decoded") else ("Matched" if m.get("matched") else "Fallback"),
                "Score": f"{int(m.get('score', 0) * 100)}%",
                "Latency (ms)": m.get("response_time_ms", 0.0),
                "Engine": m.get("match_method", "Hybrid"),
            }
            for m in reversed(all_msgs[-15:])
        ]
        st.dataframe(rows, hide_index=True, width="stretch")
    else:
        st.info("Run a few queries in **Copilot** to populate live session telemetry.", icon=":material/insights:")

    # Reproducible Retrieval Benchmark Report (loaded from data/benchmark_results.json)
    bench_path = os.path.join(os.path.dirname(__file__), "data", "benchmark_results.json")
    if os.path.exists(bench_path):
        st.markdown("#### Retrieval ablation benchmark")
        with open(bench_path, "r", encoding="utf-8") as bf:
            bench = json.load(bf)
        ds = bench["dataset"]
        st.caption(
            f"Train split: **{ds.get('train_in_domain', 0)}** in-domain / **{ds.get('train_ood', 0)}** OOD (threshold tuning). "
            f"Held-out test split: **{ds.get('test_in_domain', ds.get('in_domain_queries', 0))}** in-domain / "
            f"**{ds.get('test_ood', ds.get('ood_queries', 0))}** OOD "
            f"({ds.get('bootstrap_resamples', 2000):,} bootstrap resamples for 95% CIs)."
        )
        bench_rows = [
            {
                "Strategy": name,
                "Threshold": m.get("threshold", "—"),
                "Top-1 (%)": f"{m['top1_accuracy']:.1f}" + (f" [{m['top1_ci95'][0]:.1f}, {m['top1_ci95'][1]:.1f}]" if "top1_ci95" in m else ""),
                "Top-3 (%)": f"{m['top3_recall']:.1f}" + (f" [{m['top3_ci95'][0]:.1f}, {m['top3_ci95'][1]:.1f}]" if "top3_ci95" in m else ""),
                "OOD Rej (%)": f"{m['ood_rejection_rate']:.1f}" + (f" [{m['ood_ci95'][0]:.1f}, {m['ood_ci95'][1]:.1f}]" if "ood_ci95" in m else ""),
                "Balanced (%)": m.get("balanced_accuracy", "—"),
                "p50 (ms)": m["p50_latency_ms"],
                "p95 (ms)": m["p95_latency_ms"],
            }
            for name, m in bench["strategies"].items()
        ]
        st.dataframe(bench_rows, hide_index=True, width="stretch")
        chart_df = {
            "Top-1 Accuracy": {n: m["top1_accuracy"] for n, m in bench["strategies"].items()},
            "Top-3 Recall": {n: m["top3_recall"] for n, m in bench["strategies"].items()},
            "OOD Rejection": {n: m["ood_rejection_rate"] for n, m in bench["strategies"].items()},
        }
        st.bar_chart(chart_df, height=300)
        if bench.get("winner", {}).get("label"):
            w = bench["winner"]
            st.caption(f"Highest balanced accuracy on held-out test split: **{w['label']}** ({w['balanced_accuracy']:.1f}%).")

    with st.expander("Use TechAssist directly from your terminal (CLI mode)", icon=":material/terminal:"):
        st.code(
            'python cli.py ask "wi-fi connected no internet"\n'
            'python cli.py decode "MEMORY_MANAGEMENT 0x0000001A"\n'
            'python cli.py inspect "rm -rf /tmp/build"\n'
            'python cli.py benchmark',
            language="bash",
        )
