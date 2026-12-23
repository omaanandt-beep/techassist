"""
TechAssist CLI — Use the Offline IT Diagnostic Copilot directly from your terminal.

Examples:
    python cli.py ask "wi-fi connected but no internet"
    python cli.py decode "MEMORY_MANAGEMENT 0x0000001A"
    python cli.py inspect "rm -rf /tmp/build"
    python cli.py benchmark
"""

import argparse
import sys
from typing import List, Optional

from benchmark import format_report, run_benchmark
from chatbot import FAQChatbot
from diagnostics import decode_error_text, inspect_command_safety


def cmd_ask(query: str) -> int:
    decoded = decode_error_text(query)
    if decoded:
        print(f"\n[EXACT ERROR SIGNATURE] {decoded['name']} ({decoded['severity']} severity)")
        print(f"Category:   {decoded['category']}")
        print(f"Root cause: {decoded['root_cause']}\n")
        for i, step in enumerate(decoded["steps"], 1):
            print(f"  {i}. {step}")
        if decoded.get("commands"):
            print("\nVerified commands:")
            for c in decoded["commands"]:
                risk = inspect_command_safety(c)["level"]
                print(f"  [{risk}] {c}")
        return 0

    bot = FAQChatbot()
    res = bot.match_query(query)
    if res["matched"]:
        pct = int(res["score"] * 100)
        print(f"\n[MATCHED {pct}% | {res['confidence']} | {res['response_time_ms']:.1f} ms | {res['match_method']}]")
        print(f"Source: [{res['category']}] {res['question']}\n")
        print(res["answer"])
        if res.get("secondary_matches"):
            print("\n--- Also detected in your query ---")
            for sec in res["secondary_matches"]:
                print(f"  [{int(sec['score']*100)}%] {sec['question']}")
                print(f"  {sec['answer']}\n")
        return 0

    print(f"\n[NO HIGH-CONFIDENCE MATCH | score={res['score']:.2f} | cutoff={bot.similarity_threshold}]")
    print(res["answer"])
    if res.get("suggested_questions"):
        print("\nClosest topics:")
        for sq in res["suggested_questions"]:
            print(f"  - {sq}")
    return 0


def cmd_decode(raw_error: str) -> int:
    decoded = decode_error_text(raw_error)
    if not decoded:
        print("\nNo exact error signature matched. Try: python cli.py ask \"<error text>\"")
        return 1
    print(f"\n[ERROR DECODED] {decoded['name']}")
    print(f"Severity:   {decoded['severity']}")
    print(f"Signature:  {decoded['matched_token']}")
    print(f"Category:   {decoded['category']}")
    print(f"Root cause: {decoded['root_cause']}\n")
    print("Steps:")
    for i, step in enumerate(decoded["steps"], 1):
        print(f"  {i}. {step}")
    if decoded.get("commands"):
        print("\nCommands:")
        for c in decoded["commands"]:
            risk = inspect_command_safety(c)["level"]
            print(f"  [{risk}] {c}")
    return 0


def cmd_inspect(command: str) -> int:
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


def cmd_benchmark() -> int:
    results = run_benchmark(save_json=True)
    print("\n" + format_report(results))
    return 0


def cmd_serve(host: str = "127.0.0.1", port: int = 8000) -> int:
    import os
    import uvicorn
    from fastapi.staticfiles import StaticFiles
    from api.server import app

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
        description="TechAssist — Offline-First IT Diagnostic Copilot CLI",
    )
    sub = parser.add_subparsers(dest="subcommand", required=True)

    p_ask = sub.add_parser("ask", help="Search the 150-FAQ hybrid engine or decode an error")
    p_ask.add_argument("query", nargs="+", help="Question or error text")

    p_dec = sub.add_parser("decode", help="Deterministically decode a BSOD/Git/Python/Docker error")
    p_dec.add_argument("error", nargs="+", help="Raw error log or stop code")

    p_ins = sub.add_parser("inspect", help="Check a terminal command for safety risks")
    p_ins.add_argument("command", nargs="+", help="Shell/PowerShell/Git command to inspect")

    sub.add_parser("benchmark", help="Run the reproducible retrieval evaluation benchmark")

    p_srv = sub.add_parser("serve", help="Serve the built /web static export + 127.0.0.1 FastAPI backend")
    p_srv.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    p_srv.add_argument("--port", type=int, default=8000, help="Port (default: 8000)")

    args = parser.parse_args(argv)
    if args.subcommand == "ask":
        return cmd_ask(" ".join(args.query))
    if args.subcommand == "decode":
        return cmd_decode(" ".join(args.error))
    if args.subcommand == "inspect":
        return cmd_inspect(" ".join(args.command))
    if args.subcommand == "benchmark":
        return cmd_benchmark()
    if args.subcommand == "serve":
        return cmd_serve(host=args.host, port=args.port)
    return 1


if __name__ == "__main__":
    sys.exit(main())
