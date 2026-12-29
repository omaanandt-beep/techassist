"""
TechAssist Local FastAPI Service (`api/server.py`).
Binds strictly to `127.0.0.1` by default — exposes retrieval, ranked diagnosis,
command safety inspection, Paste-Guard, Blast Radius (read-only estimate),
fix-script generation (never executed), secret-redacted report export,
read-only Windows collectors, and Crash Time Machine.
"""

from typing import Any, Dict, List, Optional

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from collectors.windows import collect_system_snapshot
from core.blast_radius import estimate_blast_radius
from core.crash_timeline import build_pre_bugcheck_timeline, parse_minidump_file
from core.decoder import ERROR_SIGNATURES, rank_diagnoses
from core.fix_scripts import generate_fix_bundle
from core.inspector import inspect_command_safety
from core.paste_guard import analyze_paste_blob
from core.redaction import export_redacted_html, export_redacted_markdown
from core.retrieval import FAQChatbot
from core.wizards import DIAGNOSTIC_TREES

app = FastAPI(
    title="TechAssist Local Diagnostic API",
    version="0.4.2",
    description="Localhost-only (127.0.0.1) IT diagnostics, safety inspection, and redacted reporting API.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://omaanandt-beep.github.io",
        "http://127.0.0.1:8000",
        "http://localhost:8000",
        "http://127.0.0.1:3000",
        "http://localhost:3000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def add_pna_header(request: Request, call_next) -> Response:
    response = await call_next(request)
    if request.headers.get("Access-Control-Request-Private-Network") == "true":
        response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response

_bot: Optional[FAQChatbot] = None


def _get_bot() -> FAQChatbot:
    global _bot
    if _bot is None:
        _bot = FAQChatbot()
    return _bot


class AskRequest(BaseModel):
    query: str
    strategy: Optional[str] = None


class DecodeRequest(BaseModel):
    text: str
    snapshot: Optional[Dict[str, Any]] = None
    top_n: int = Field(default=5, ge=1, le=20)


class InspectRequest(BaseModel):
    command: str


class PasteGuardRequest(BaseModel):
    blob: str


class BlastRadiusRequest(BaseModel):
    pattern: str
    base_dir: Optional[str] = None


class FixScriptRequest(BaseModel):
    title: str
    commands: List[str]
    shell: str = "powershell"
    rollback_commands: Optional[List[str]] = None


class RedactReportRequest(BaseModel):
    title: str
    sections: Dict[str, str]
    format: str = "markdown"  # "markdown" | "html"


class CrashTimelineRequest(BaseModel):
    events: List[Dict[str, Any]]
    bugcheck_timestamp: str
    window_minutes: int = Field(default=10, ge=1, le=120)
    minidump_path: Optional[str] = None


@app.get("/health")
def health() -> Dict[str, Any]:
    return {
        "status": "ok",
        "bind_policy": "127.0.0.1-only",
        "signatures": len(ERROR_SIGNATURES),
        "wizards": len(DIAGNOSTIC_TREES),
    }


@app.post("/api/ask")
def api_ask(req: AskRequest) -> Dict[str, Any]:
    return _get_bot().match_query(req.query, strategy=req.strategy)


@app.post("/api/decode")
def api_decode(req: DecodeRequest) -> Dict[str, Any]:
    results = rank_diagnoses(req.text, snapshot=req.snapshot, top_n=req.top_n)
    return {"count": len(results), "diagnoses": results}


@app.get("/api/wizards")
def api_wizards() -> Dict[str, Any]:
    return {"count": len(DIAGNOSTIC_TREES), "wizards": DIAGNOSTIC_TREES}


@app.post("/api/inspect")
def api_inspect(req: InspectRequest) -> Dict[str, Any]:
    return inspect_command_safety(req.command)


@app.post("/api/paste-guard")
def api_paste_guard(req: PasteGuardRequest) -> Dict[str, Any]:
    return analyze_paste_blob(req.blob)


@app.post("/api/blast-radius")
def api_blast_radius(req: BlastRadiusRequest) -> Dict[str, Any]:
    return estimate_blast_radius(req.pattern, base_dir=req.base_dir)


@app.post("/api/fix-script")
def api_fix_script(req: FixScriptRequest) -> Dict[str, Any]:
    return generate_fix_bundle(
        title=req.title,
        commands=req.commands,
        shell=req.shell,
        rollback_commands=req.rollback_commands,
    )


@app.post("/api/redact-report")
def api_redact_report(req: RedactReportRequest) -> Dict[str, Any]:
    if req.format.lower() == "html":
        return export_redacted_html(req.title, req.sections)
    return export_redacted_markdown(req.title, req.sections)


@app.get("/api/collectors/snapshot")
def api_collectors_snapshot() -> Dict[str, Any]:
    return collect_system_snapshot().to_dict()


@app.post("/api/crash-timeline")
def api_crash_timeline(req: CrashTimelineRequest) -> Dict[str, Any]:
    timeline = build_pre_bugcheck_timeline(
        events=req.events,
        bugcheck_timestamp=req.bugcheck_timestamp,
        window_minutes=req.window_minutes,
    )
    dump_info = parse_minidump_file(req.minidump_path) if req.minidump_path else None
    return {"timeline": timeline, "minidump": dump_info}


def main() -> None:
    import uvicorn

    uvicorn.run("api.server:app", host="127.0.0.1", port=8000, reload=False)


if __name__ == "__main__":
    main()
