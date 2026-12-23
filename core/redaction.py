"""
Secret Redaction & Redacted Report Exporter (`core/redaction.py`).
Strips API keys, bearer/JWT tokens, passwords, private key blocks, emails, and
Windows/POSIX home usernames before exporting Markdown or HTML diagnostic reports.
"""

import html
import re
from datetime import datetime, timezone
from typing import Any, Dict, List, Tuple

REDACTION_RULES: List[Tuple[str, str, str]] = [
    ("PRIVATE_KEY", r"-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----", "[REDACTED_PRIVATE_KEY]"),
    ("OPENAI_KEY", r"\bsk-[A-Za-z0-9_\-]{20,}\b", "[REDACTED_API_KEY]"),
    ("GITHUB_TOKEN", r"\b(ghp|gho|ghu|ghs|ghr|github_pat)_[A-Za-z0-9_]{20,}\b", "[REDACTED_GITHUB_TOKEN]"),
    ("AWS_KEY", r"\bAKIA[0-9A-Z]{16}\b", "[REDACTED_AWS_KEY]"),
    ("JWT", r"\beyJ[A-Za-z0-9_\-]+\.eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\b", "[REDACTED_JWT]"),
    ("BEARER_TOKEN", r"(?i)(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", r"\1[REDACTED_TOKEN]"),
    ("URL_CRED", r"(https?://[^:\s/@]+:)([^@\s/]+)(@)", r"\1[REDACTED_PASSWORD]\3"),
    ("KV_SECRET", r"(?i)\b(password|passwd|pwd|secret|api_key|apikey|token|access_token)\s*([=:])\s*['\"]?[^\s'\",;&]+['\"]?", r"\1\2[REDACTED]"),
    ("SERIAL_NUMBER", r"(?i)\b(serial(?:\s*number)?|sn|service\s*tag)\s*([=:])\s*['\"]?[A-Za-z0-9\-]{6,}['\"]?", r"\1\2[REDACTED_SERIAL]"),
    ("HOSTNAME_KV", r"(?i)\b(host\s*name|hostname|computer\s*name)\s*([=:. ]+)\s*[A-Za-z0-9][A-Za-z0-9.\-]{2,}", r"\1\2[REDACTED_HOST]"),
    ("MAC_ADDRESS", r"\b(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}\b", "[REDACTED_MAC]"),
    ("IPV4_ADDRESS", r"\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\b", "[REDACTED_IP]"),
    ("EMAIL", r"\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b", "[REDACTED_EMAIL]"),
    ("WIN_USER_PATH", r"(?i)(C:\\Users\\)([^\\/\r\n\"]+)", r"\1[USER]"),
    ("POSIX_HOME_PATH", r"(/home/|/Users/)([^/\s\"']+)", r"\1[USER]"),
]


def redact_text(text: str) -> Tuple[str, Dict[str, int]]:
    """Redacts sensitive tokens from text and returns `(redacted_text, counts_by_rule)`."""
    if not text:
        return "", {}
    out = text
    counts: Dict[str, int] = {}
    for label, pattern, replacement in REDACTION_RULES:
        out, n = re.subn(pattern, replacement, out)
        if n:
            counts[label] = n
    return out, counts


def export_redacted_markdown(title: str, sections: Dict[str, str]) -> Dict[str, Any]:
    """Exports a redacted Markdown report along with a redaction summary."""
    total_counts: Dict[str, int] = {}
    safe_title, tc = redact_text(title)
    for k, v in tc.items():
        total_counts[k] = total_counts.get(k, 0) + v

    lines = [
        f"# {safe_title}",
        f"_Exported: {datetime.now(timezone.utc).isoformat()} (secrets automatically redacted)_",
        "",
    ]
    for heading, body in sections.items():
        clean_h, hc = redact_text(heading)
        clean_b, bc = redact_text(body)
        for d in (hc, bc):
            for k, v in d.items():
                total_counts[k] = total_counts.get(k, 0) + v
        lines.append(f"## {clean_h}")
        lines.append(clean_b)
        lines.append("")

    content = "\n".join(lines).strip() + "\n"
    return {
        "format": "markdown",
        "content": content,
        "redaction_counts": total_counts,
        "total_redactions": sum(total_counts.values()),
    }


def export_redacted_html(title: str, sections: Dict[str, str]) -> Dict[str, Any]:
    """Exports a self-contained, HTML-escaped, secret-redacted HTML diagnostic report."""
    md_res = export_redacted_markdown(title, sections)
    safe_title, _ = redact_text(title)

    body_parts = []
    for heading, body in sections.items():
        ch, _ = redact_text(heading)
        cb, _ = redact_text(body)
        body_parts.append(
            f"<section><h2>{html.escape(ch)}</h2><pre>{html.escape(cb)}</pre></section>"
        )

    doc = (
        "<!DOCTYPE html><html lang='en'><head><meta charset='utf-8'/>"
        f"<title>{html.escape(safe_title)}</title>"
        "<style>body{font-family:system-ui,sans-serif;background:#070B14;color:#E2E8F0;padding:24px;line-height:1.6;}"
        "section{background:#0E1525;border:1px solid #1E293B;border-radius:12px;padding:16px;margin:12px 0;}"
        "h1,h2{color:#F8FAFC;margin-top:0;}pre{white-space:pre-wrap;word-break:break-word;margin:0;color:#CBD5E1;}"
        ".meta{color:#94A3B8;font-size:0.85rem;}</style></head><body>"
        f"<h1>{html.escape(safe_title)}</h1>"
        f"<p class='meta'>Exported: {datetime.now(timezone.utc).isoformat()} | Redacted items: {md_res['total_redactions']}</p>"
        + "".join(body_parts)
        + "</body></html>"
    )
    return {
        "format": "html",
        "content": doc,
        "redaction_counts": md_res["redaction_counts"],
        "total_redactions": md_res["total_redactions"],
    }
