"""
PR / Directory Command Safety Scanner (`scripts/pr_scan.py`).
Outputs a Markdown PR comment table (`file:line`, command, verdict, reason, safer alternative)
and optionally exits non-zero when any DANGEROUS finding is detected.
"""

import argparse
import os
import sys
from typing import Any, Dict, List

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from core.file_scanner import SUPPORTED_EXTS, _is_dockerfile, scan_file  # noqa: E402


def collect_target_files(paths: List[str]) -> List[str]:
    targets: List[str] = []
    for p in paths:
        if os.path.isfile(p):
            targets.append(p)
        elif os.path.isdir(p):
            for root, dirs, files in os.walk(p):
                dirs[:] = [d for d in dirs if d not in (".git", ".venv", "node_modules", ".next", "out", "__pycache__")]
                for fn in files:
                    fp = os.path.join(root, fn)
                    ext = os.path.splitext(fn)[1].lower()
                    if ext in SUPPORTED_EXTS or _is_dockerfile(fp):
                        targets.append(fp)
    return sorted(set(targets))


def render_pr_comment(findings: List[Dict[str, Any]]) -> str:
    if not findings:
        return (
            "## TechAssist Command Safety Report\n\n"
            "No `CAUTION` or `DANGEROUS` commands detected in the scanned files.\n"
        )
    dang = sum(1 for f in findings if f["level"] == "DANGEROUS")
    caut = sum(1 for f in findings if f["level"] == "CAUTION")
    lines = [
        "## TechAssist Command Safety Report",
        "",
        f"Found **{dang} DANGEROUS** and **{caut} CAUTION** command(s).",
        "",
        "| File:Line | Verdict | Command | Reason | Safer Alternative |",
        "| :--- | :---: | :--- | :--- | :--- |",
    ]
    for f in findings:
        cmd_esc = f["command"].replace("|", "\\|").replace("`", "'")
        reason_esc = f["reason"].replace("|", "\\|")
        alt_esc = f["safer_alternative"].replace("|", "\\|")
        lines.append(
            f"| `{f['file']}:{f['line']}` | **{f['level']}** | `{cmd_esc}` | {reason_esc} | {alt_esc} |"
        )
    lines.append("")
    lines.append("_Generated without executing any scanned command._")
    return "\n".join(lines) + "\n"


def main(argv: List[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Scan files for risky commands and emit PR comment Markdown.")
    parser.add_argument("paths", nargs="+", help="Files or directories to scan.")
    parser.add_argument("--out", default="techassist-pr-report.md", help="Output Markdown report path.")
    parser.add_argument("--fail-on-dangerous", action="store_true", help="Exit 1 if any DANGEROUS finding exists.")
    args = parser.parse_args(argv)

    files = collect_target_files(args.paths)
    findings: List[Dict[str, Any]] = []
    for fp in files:
        findings.extend(scan_file(fp))

    md = render_pr_comment(findings)
    if args.out:
        with open(args.out, "w", encoding="utf-8") as f:
            f.write(md)

    dang = sum(1 for f in findings if f["level"] == "DANGEROUS")
    caut = sum(1 for f in findings if f["level"] == "CAUTION")
    gh_out = os.environ.get("GITHUB_OUTPUT")
    if gh_out:
        with open(gh_out, "a", encoding="utf-8") as gf:
            gf.write(f"dangerous={dang}\n")
            gf.write(f"caution={caut}\n")

    print(md)
    return 1 if (args.fail_on_dangerous and dang > 0) else 0


if __name__ == "__main__":
    raise SystemExit(main())
