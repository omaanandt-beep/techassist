import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const ENDPOINTS = [
  { method: "GET", path: "/health", desc: "Service status, bind policy (127.0.0.1-only), signature & wizard counts." },
  { method: "POST", path: "/api/ask", desc: "Query the pluggable retrieval engine (word, char, hybrid, hybrid+dense)." },
  { method: "POST", path: "/api/decode", desc: "Ranked error-signature diagnosis with confidence, evidence, and fix steps." },
  { method: "GET", path: "/api/wizards", desc: "YAML-backed guided diagnostic decision trees." },
  { method: "POST", path: "/api/inspect", desc: "Token-based command safety inspection (unparseable = CAUTION)." },
  { method: "POST", path: "/api/paste-guard", desc: "Multi-command blob splitter with per-command verdicts & safer alternatives." },
  { method: "POST", path: "/api/blast-radius", desc: "Read-only glob expansion (file count, bytes, git-tracked estimate)." },
  { method: "POST", path: "/api/fix-script", desc: "Generates dry-run fix script, rollback script, and SHA-256 receipt." },
  { method: "POST", path: "/api/redact-report", desc: "Secret-redacted Markdown or HTML diagnostic report exporter." },
  { method: "GET", path: "/api/collectors/snapshot", desc: "Strictly read-only Windows diagnostic snapshot." },
  { method: "POST", path: "/api/crash-timeline", desc: "10-minute pre-BugCheck timeline + minimal minidump metadata parser." },
];

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <Badge className="mb-3">Documentation</Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-white">CLI, Local API & Rule Schemas</h1>
      <p className="mt-2 max-w-2xl text-sm text-zinc-400">
        Everything runs locally with consistent JSON schemas validated on every push in CI.
      </p>

      <div className="mt-8 space-y-6">
        <Card>
          <h2 className="text-sm font-semibold text-white">CLI Commands</h2>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-white/[0.06] bg-canvas p-4 font-mono text-xs leading-6 text-zinc-300">
{`pip install -e ".[dense,api]"
techassist serve                         # Serve /web static export + 127.0.0.1 API
techassist ask "wi-fi connected no internet"
techassist decode "MEMORY_MANAGEMENT 0x0000001A"
techassist inspect "rm -r -f ./build"
techassist benchmark                     # Re-run ablation on eval/dataset.json`}
          </pre>
        </Card>

        <Card className="p-0">
          <div className="border-b border-white/[0.08] px-5 py-4">
            <h2 className="text-sm font-semibold text-white">FastAPI Endpoints (127.0.0.1:8000)</h2>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {ENDPOINTS.map((ep) => (
              <div key={ep.path} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-14 shrink-0 font-mono text-[11px] font-semibold text-sky-400">{ep.method}</span>
                <code className="w-56 shrink-0 font-mono text-xs text-zinc-100">{ep.path}</code>
                <span className="text-xs text-zinc-400">{ep.desc}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold text-white">Shared Rule Synchronization</h2>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">
            Command safety definitions live in <code className="font-mono text-zinc-200">rules/inspector_rules.json</code> and are consumed by both Python (<code className="font-mono text-zinc-200">core/inspector.py</code>) and TypeScript (<code className="font-mono text-zinc-200">web/lib/inspector.ts</code>). Error signatures (<code className="font-mono text-zinc-200">rules/signatures.yaml</code>) and guided trees (<code className="font-mono text-zinc-200">rules/wizards.yaml</code>) are validated against JSON Schemas via <code className="font-mono text-zinc-200">python scripts/validate_rules.py</code>.
          </p>
        </Card>
      </div>
    </div>
  );
}
