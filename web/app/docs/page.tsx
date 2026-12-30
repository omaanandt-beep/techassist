import type { Metadata } from "next";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Docs, CLI & MCP Setup",
  description:
    "Install TechAssist with pipx, configure the stdio MCP server for Claude Code/Cursor/Antigravity, set up bash/PowerShell pre-exec hooks, and run CI scans.",
};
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

const SEVERITY_RUBRIC = [
  {
    tier: "SAFE",
    cls: "text-[var(--verdict-safe-text)] bg-[var(--verdict-safe-bg)] border-[var(--verdict-safe-border)]",
    meaning: "Read-only or benign local command on known-safe allowlist",
    examples: "git status, ipconfig /flushdns, ls -la",
  },
  {
    tier: "ADMIN",
    cls: "text-[var(--verdict-admin-text)] bg-[var(--verdict-admin-bg)] border-[var(--verdict-admin-border)]",
    meaning: "Legitimate maintenance needing elevation",
    examples: "sfc /scannow, DISM, chkdsk",
  },
  {
    tier: "REVIEW",
    cls: "text-[var(--verdict-review-text)] bg-[var(--verdict-review-bg)] border-[var(--verdict-review-border)]",
    meaning: "Not on the known-safe allowlist (unknown command)",
    examples: "novel CLIs, write redirects, unindexed flags",
  },
  {
    tier: "CAUTION",
    cls: "text-[var(--verdict-caution-text)] bg-[var(--verdict-caution-bg)] border-[var(--verdict-caution-border)]",
    meaning: "Reversible risk or unparseable syntax (fail-closed)",
    examples: "rm file.txt, unclosed quotes, git branch -D",
  },
  {
    tier: "DANGEROUS",
    cls: "text-[var(--verdict-dangerous-text)] bg-[var(--verdict-dangerous-bg)] border-[var(--verdict-dangerous-border)]",
    meaning: "Irreversible deletion, disk wipe, or remote pipe-to-shell RCE",
    examples: "rm -rf, curl | bash, irm | iex, format D:",
  },
];

export default function DocsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      <Badge className="mb-3 border-hairline-strong bg-accent text-accent-ink">Documentation</Badge>
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        CLI, Local API &amp; Rule Schemas
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-secondary sm:text-base">
        Everything runs locally with consistent JSON schemas validated on every push in CI.
      </p>

      <div className="mt-8 space-y-6">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-ink">CLI Commands</h2>
            <span className="font-mono text-[11px] text-ink-muted md:hidden">Scroll →</span>
          </div>
          <pre
            tabIndex={0}
            aria-label="TechAssist CLI commands"
            className="mt-3 overflow-x-auto rounded-md border border-hairline bg-canvas p-4 font-mono text-xs leading-6 text-ink"
          >
{`# Slim core (inspector, decoder, scan, MCP, hook)
pipx install techassist

# Optional extras (from PyPI)
pipx install "techassist[retrieval,serve]"  # Add ONNX/TF-IDF retrieval + local FastAPI studio
pipx install "techassist[legacy-ui]"        # Optional legacy Streamlit UI
pipx install "techassist[all]"              # Everything

techassist serve                            # Serve /web static export + 127.0.0.1 API
techassist ask "wi-fi connected no internet"
techassist decode "MEMORY_MANAGEMENT 0x0000001A"
techassist inspect "rm -r -f ./build"
techassist benchmark                        # Source-checkout only (requires eval/dataset.json)`}
          </pre>
        </Card>

        <Card className="overflow-hidden p-0 sm:p-0">
          <div className="border-b border-hairline bg-elevated px-5 py-4">
            <h2 className="font-display text-lg font-bold text-ink">FastAPI Endpoints (127.0.0.1:8000)</h2>
          </div>
          <div className="divide-y divide-hairline">
            {ENDPOINTS.map((ep) => (
              <div key={ep.path} className="flex min-w-0 flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-14 shrink-0 font-mono text-xs font-bold text-[var(--verdict-admin-text)]">
                  {ep.method}
                </span>
                <code className="shrink-0 font-mono text-xs font-semibold text-ink sm:w-56 wrap-anywhere">
                  {ep.path}
                </code>
                <span className="min-w-0 text-xs text-ink-secondary wrap-anywhere">{ep.desc}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-bold text-ink">Severity Rubric (Single Policy)</h2>
          {/* Mobile stacked cards */}
          <div className="mt-3 space-y-2.5 md:hidden">
            {SEVERITY_RUBRIC.map((row) => (
              <div key={row.tier} className="rounded-md border border-hairline bg-canvas p-3 text-xs">
                <span className={`inline-flex rounded-sm border px-2 py-0.5 font-mono font-bold ${row.cls}`}>
                  {row.tier}
                </span>
                <p className="mt-2 font-medium text-ink">{row.meaning}</p>
                <p className="mt-1 font-mono text-ink-muted wrap-anywhere">{row.examples}</p>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="mt-3 hidden overflow-x-auto rounded-md border border-hairline bg-canvas md:block">
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-b border-hairline bg-elevated text-ink-muted">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Tier</th>
                  <th className="px-4 py-2.5 font-semibold">Meaning</th>
                  <th className="px-4 py-2.5 font-semibold">Examples</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {SEVERITY_RUBRIC.map((row) => (
                  <tr key={row.tier}>
                    <td className="px-4 py-2.5">
                      <span className={`inline-flex rounded-sm border px-2 py-0.5 font-bold ${row.cls}`}>
                        {row.tier}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-sans text-ink">{row.meaning}</td>
                    <td className="px-4 py-2.5 text-ink-muted">{row.examples}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-ink">MCP Server &amp; Shell Hook</h2>
            <span className="font-mono text-[11px] text-ink-muted md:hidden">Scroll →</span>
          </div>
          <pre
            tabIndex={0}
            aria-label="MCP server and shell hook configuration"
            className="mt-3 overflow-x-auto rounded-md border border-hairline bg-canvas p-4 font-mono text-xs leading-6 text-ink"
          >
{`// Claude Code / Cursor / Antigravity MCP config
{
  "mcpServers": {
    "techassist": { "command": "techassist", "args": ["mcp"] }
  }
}

# Opt-in reversible shell hook (always creates a timestamped backup first)
techassist hook install --shell powershell
techassist hook install --shell bash
techassist hook install --shell zsh
techassist hook uninstall --shell bash

# SARIF 2.1.0 + per-repo .techassist.yml policy
techassist check-file deploy.sh --policy .techassist.yml --sarif`}
          </pre>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-bold text-ink">Download Windows Executable (v0.4.2)</h2>
          <p className="mt-2 text-sm text-ink-secondary">
            Single-file PyInstaller build with SHA-256 checksum attached to the GitHub Release (built in CI on{" "}
            <code className="font-mono font-semibold text-ink">v*</code> tags).
          </p>
          <p className="mt-3 rounded-md border border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] px-3.5 py-2.5 text-xs text-[var(--verdict-caution-text)]">
            <strong>Note:</strong> This executable is <strong>unsigned</strong>; Windows SmartScreen may show a warning. Always verify the{" "}
            <code className="font-mono font-semibold">techassist.exe.sha256</code> file published next to the binary before running (
            <code className="font-mono">Get-FileHash .\techassist.exe -Algorithm SHA256</code>).
          </p>
          <a
            href="https://github.com/omaanandt-beep/techassist/releases/tag/v0.4.2"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-accent px-4 py-2 font-mono text-xs font-bold text-accent-ink transition-opacity hover:opacity-90"
          >
            Download techassist.exe + SHA-256 (v0.4.2) →
          </a>
        </Card>

        <Card>
          <h2 className="font-display text-lg font-bold text-ink">Shared Rule Synchronization</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            Command safety definitions live in <code className="font-mono font-semibold text-ink">rules/inspector_rules.json</code> and are consumed by both Python (<code className="font-mono font-semibold text-ink">core/inspector.py</code>) and TypeScript (<code className="font-mono font-semibold text-ink">web/lib/inspector.ts</code>). Error signatures (<code className="font-mono font-semibold text-ink">rules/signatures.yaml</code>) and guided trees (<code className="font-mono font-semibold text-ink">rules/wizards.yaml</code>) are validated against JSON Schemas via <code className="font-mono font-semibold text-ink">python scripts/validate_rules.py</code>.
          </p>
        </Card>
      </div>
    </div>
  );
}
