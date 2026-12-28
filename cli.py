"""
TechAssist CLI — Local-first PC Doctor & Command Safety Layer.

Commands:
    techassist scan [--diff] [--out <path>]
    techassist check "<cmd>"
    techassist check-file <path> [--fail-on-dangerous]
    techassist decode "<error text>"
    techassist inspect "<cmd>"
    techassist ask "<query>"
    techassist benchmark
    techassist serve [--host 127.0.0.1] [--port 8000]
"""

import argparse
import json
import os
import sys
from typing import List, Optional

from collectors.windows import collect_system_snapshot
from core.decoder import rank_diagnoses
from core.file_scanner import scan_file
from core.inspector import inspect_command_safety
from core.scan_history import latest_diff, save_scan


def _missing_extra_msg(feature: str, extra: str) -> int:
    print(f"Missing optional dependency for `{feature}`. Install with: pipx install \"techassist[{extra}]\"  (or pip install \"techassist[{extra}]\")", file=sys.stderr)
    return 2


def cmd_ask(query: str) -> int:
    ranked = rank_diagnoses(query, top_n=1)
    if ranked:
        d = ranked[0]
        print(f"\n[EXACT ERROR SIGNATURE | confidence={d['confidence']}] {d['name']} ({d['severity']})")
        print(f"Category:   {d['category']}")
        print(f"Root cause: {d['root_cause']}\n")
        for i, step in enumerate(d["steps"], 1):
            print(f"  {i}. {step}")
        if d.get("commands"):
            print("\nCommands:")
            for c in d["commands"]:
                print(f"  [{inspect_command_safety(c)['level']}] {c}")
        return 0

    try:
        from core.retrieval import FAQChatbot
    except ImportError:
        return _missing_extra_msg("ask", "retrieval")

    bot = FAQChatbot()
    res = bot.match_query(query)
    if res["matched"]:
        print(f"\n[MATCHED {int(res['score']*100)}% | {res['confidence']} | {res['response_time_ms']:.1f} ms | {res['match_method']}]")
        print(f"Source: [{res['category']}] {res['question']}\n")
        print(res["answer"])
        return 0

    print(f"\n[I DON'T KNOW | score={res['score']:.2f} | cutoff={bot.similarity_threshold}]")
    print(res["answer"])
    if res.get("suggested_questions"):
        print("\nClosest topics:")
        for sq in res["suggested_questions"]:
            print(f"  - {sq}")
    return 0


def cmd_decode(raw_error: str) -> int:
    ranked = rank_diagnoses(raw_error, top_n=3)
    if not ranked:
        print("\nNo exact error signature matched. Try: techassist ask \"<error text>\"")
        return 1
    d = ranked[0]
    print(f"\n[ERROR DECODED | confidence={d['confidence']}] {d['name']}")
    print(f"Severity:   {d['severity']}")
    print(f"Evidence:   {'; '.join(d['evidence'])}")
    print(f"Category:   {d['category']}")
    print(f"Root cause: {d['root_cause']}\n")
    for i, step in enumerate(d["steps"], 1):
        print(f"  {i}. {step}")
    if d.get("commands"):
        print("\nCommands:")
        for c in d["commands"]:
            print(f"  [{inspect_command_safety(c)['level']}] {c}")
    return 0


def cmd_check(command: str) -> int:
    rep = inspect_command_safety(command)
    print(f"\n[COMMAND SAFETY VERDICT: {rep['level']}]")
    print(f"Command: {rep['command']}")
    print(f"Advice:  {rep['recommendation']}")
    if rep["findings"]:
        print("\nRisk flags:")
        for f in rep["findings"]:
            print(f"  - [{f['level']}] {f['reason']}")
    if rep["explanations"]:
        print("\nWhat it does:")
        for e in rep["explanations"]:
            print(f"  - {e}")
    return 0


def cmd_check_file(path: str, fail_on_dangerous: bool = False) -> int:
    if not os.path.isfile(path):
        print(f"ERROR: File not found: {path}", file=sys.stderr)
        return 2
    findings = scan_file(path)
    if not findings:
        print(f"[OK] No CAUTION/DANGEROUS commands found in {path}")
        return 0
    has_dangerous = False
    for f in findings:
        if f["level"] == "DANGEROUS":
            has_dangerous = True
        print(f"{f['file']}:{f['line']} [{f['level']}] {f['command']}")
        print(f"  Reason: {f['reason']}")
        print(f"  Safer:  {f['safer_alternative']}")
    return 1 if (fail_on_dangerous and has_dangerous) else 0


def cmd_scan(do_diff: bool = False, out_path: Optional[str] = None) -> int:
    snap = collect_system_snapshot().to_dict()
    diff_info = latest_diff(snap) if do_diff else None
    saved_path = save_scan(snap)

    if out_path:
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(snap, f, indent=2)

    print(f"\n[TECHASSIST READ-ONLY SCAN] Platform: {snap['platform']} | Saved: {saved_path}")
    for key in ("bugchecks", "network", "disks", "battery", "updates", "drivers"):
        part = snap[key]
        status = part["status"]
        detail = f"({part['reason']})" if part.get("reason") else ""
        if status == "ok" and isinstance(part["data"], list):
            detail = f"({len(part['data'])} items)"
        elif status == "ok" and isinstance(part["data"], dict) and "adapters" in part["data"]:
            detail = f"({len(part['data']['adapters'])} adapters)"
        print(f"  - {key:<10}: {status} {detail}".rstrip())

    if do_diff:
        print("\n[SCAN DIFF]")
        if diff_info is None:
            print("  No previous scan found in ~/.techassist/scans (baseline saved).")
        elif not diff_info["has_changes"]:
            print("  No changes since previous scan.")
        else:
            print(f"  New BugChecks: {len(diff_info['new_bugchecks'])}")
            print(f"  New Updates:   {len(diff_info['new_updates'])}")
            print(f"  New Drivers:   {len(diff_info['new_drivers'])}")
            print(f"  Disk changes:  {len(diff_info['disk_changes'])}")
    return 0


def cmd_benchmark() -> int:
    try:
        from eval.run_eval import format_console_report, run_ablation
    except ImportError:
        return _missing_extra_msg("benchmark", "retrieval")
    results = run_ablation(include_dense=True, save_json=True)
    print("\n" + format_console_report(results))
    return 0


def cmd_serve(host: str = "127.0.0.1", port: int = 8000) -> int:
    try:
        import uvicorn
        from fastapi.staticfiles import StaticFiles
        from api.server import app
    except ImportError:
        return _missing_extra_msg("serve", "serve")

    web_out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web", "out")
    if os.path.isdir(web_out):
        app.mount("/", StaticFiles(directory=web_out, html=True), name="web")
        print(f"Serving TechAssist static web build ({web_out}) + API at http://{host}:{port}")
    else:
        print(f"WARNING: {web_out} not found. Run 'cd web && npm run build' first. Serving API only at http://{host}:{port}")
    uvicorn.run(app, host=host, port=port, reload=False)
    return 0


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        prog="techassist",
        description="TechAssist — Local-First PC Doctor & Command Safety Layer",
    )
    sub = parser.add_subparsers(dest="subcommand", required=True)

    p_scan = sub.add_parser("scan", help="Run strictly read-only Windows collectors")
    p_scan.add_argument("--diff", action="store_true", help="Diff against the previous scan in ~/.techassist/scans")
    p_scan.add_argument("--out", default=None, help="Optional extra JSON output file")

    p_check = sub.add_parser("check", help="Check a command for safety risks")
    p_check.add_argument("command", nargs="+", help="Shell/PowerShell/Git command to inspect")

    p_cf = sub.add_parser("check-file", help="Scan a script, Dockerfile, workflow, or Markdown file")
    p_cf.add_argument("path", help="File path to scan")
    p_cf.add_argument("--fail-on-dangerous", action="store_true", help="Exit 1 if any DANGEROUS finding is present")
    p_cf.add_argument("--sarif", action="store_true", help="Output findings in SARIF 2.1.0 JSON format")
    p_cf.add_argument("--policy", default=None, help="Optional .techassist.yml policy file")

    sub.add_parser("mcp", help="Run stdio MCP server (check_command, check_blob, decode_error)")

    p_hook = sub.add_parser("hook", help="Opt-in, reversible shell safety hook (backs up profile first)")
    p_hook.add_argument("action", choices=["install", "uninstall"], help="Install or uninstall hook")
    p_hook.add_argument("--shell", choices=["powershell", "bash", "zsh"], default="powershell", help="Target shell")
    p_hook.add_argument("--profile", default=None, help="Optional explicit profile path")

    p_ask = sub.add_parser("ask", help="Search the FAQ knowledge base or decode an error")
    p_ask.add_argument("query", nargs="+", help="Question or error text")

    p_dec = sub.add_parser("decode", help="Deterministically decode a BSOD/Git/Python/Docker error")
    p_dec.add_argument("error", nargs="+", help="Raw error log or stop code")

    p_ins = sub.add_parser("inspect", help="Alias for `check`")
    p_ins.add_argument("command", nargs="+", help="Shell/PowerShell/Git command to inspect")

    sub.add_parser("benchmark", help="Run the reproducible retrieval evaluation ablation")

    p_srv = sub.add_parser("serve", help="Serve the built /web static export + 127.0.0.1 FastAPI backend")
    p_srv.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    p_srv.add_argument("--port", type=int, default=8000, help="Port (default: 8000)")

    args = parser.parse_args(argv)
    if args.subcommand == "scan":
        return cmd_scan(do_diff=args.diff, out_path=args.out)
    if args.subcommand in ("check", "inspect"):
        return cmd_check(" ".join(args.command))
    if args.subcommand == "check-file":
        if args.sarif or args.policy:
            from core.policy import apply_policy, load_policy
            from core.sarif import findings_to_sarif
            findings = scan_file(args.path)
            if args.policy:
                pol = load_policy(args.policy)
                for item in findings:
                    item["level"] = apply_policy(item.get("command", ""), item.get("level", "SAFE"), pol)
            if args.sarif:
                print(json.dumps(findings_to_sarif(findings), indent=2))
                return 1 if args.fail_on_dangerous and any(f["level"] == "DANGEROUS" for f in findings) else 0
            return 1 if args.fail_on_dangerous and any(f["level"] == "DANGEROUS" for f in findings) else 0
        return cmd_check_file(args.path, fail_on_dangerous=args.fail_on_dangerous)
    if args.subcommand == "mcp":
        from core.mcp_server import serve_stdio
        return serve_stdio()
    if args.subcommand == "hook":
        from core.shell_hook import install_hook, uninstall_hook
        res = install_hook(args.shell, profile_path=args.profile) if args.action == "install" else uninstall_hook(args.shell, profile_path=args.profile)
        print(json.dumps(res, indent=2))
        return 0
    if args.subcommand == "ask":
        return cmd_ask(" ".join(args.query))
    if args.subcommand == "decode":
        return cmd_decode(" ".join(args.error))
    if args.subcommand == "benchmark":
        return cmd_benchmark()
    if args.subcommand == "serve":
        return cmd_serve(host=args.host, port=args.port)
    return 1


if __name__ == "__main__":
    sys.exit(main())
