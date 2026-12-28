"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

function clientRedact(text: string): { out: string; count: number } {
  let count = 0;
  const rules: Array<[RegExp, string]> = [
    [/\bsk-[A-Za-z0-9_-]{20,}\b/g, "[REDACTED_API_KEY]"],
    [/\b(ghp|gho|github_pat)_[A-Za-z0-9_]{20,}\b/g, "[REDACTED_GITHUB_TOKEN]"],
    [/\bAKIA[0-9A-Z]{16}\b/g, "[REDACTED_AWS_KEY]"],
    [/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[REDACTED_EMAIL]"],
    [/(password|token|secret|api_key)\s*([=:])\s*['"]?(?!\[REDACTED)[^\s'",;&]+['"]?/gi, "$1$2[REDACTED]"],
    [/(C:\\Users\\)([^\\/\r\n"]+)/gi, "$1[USER]"],
  ];
  let out = text;
  for (const [rx, rep] of rules) {
    out = out.replace(rx, (...args) => {
      count++;
      return rep.replace(/\$(\d)/g, (_, d) => String(args[Number(d)] ?? ""));
    });
  }
  return { out, count };
}

export default function ReportsPage() {
  const [raw, setRaw] = useState(
    "OPENAI_API_KEY=sk-proj1234567890abcdefghijklmnop\nuser=alice.dev@example.com\npath=C:\\Users\\Alice\\Desktop\\app.py\npassword=SuperSecretPass99"
  );

  const redacted = useMemo(() => clientRedact(raw), [raw]);

  const dryRunScript = `# TechAssist generated fix script (dry-run default — NEVER auto-executed)
param([switch]$Execute)
$DryRun = -not $Execute
function Invoke-SafeStep([string]$Command) {
    if ($DryRun) { Write-Host "[DRY-RUN] $Command" -ForegroundColor Cyan }
    else { Invoke-Expression $Command }
}
Invoke-SafeStep 'ipconfig /flushdns'
Invoke-SafeStep 'ipconfig /renew'`;

  function downloadFile(name: string, content: string, mime: string) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <Badge className="mb-2 border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]">
          Secret redaction + dry-run default
        </Badge>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Redacted Reports &amp; Fix Script Bundles
        </h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Strip API keys, tokens, emails, and local usernames before exporting — and generate dry-run scripts that are never auto-executed.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <label htmlFor="reports-raw-input" className="mb-2 block font-mono text-xs font-semibold uppercase text-ink-muted">
            Raw diagnostic input
          </label>
          <textarea
            id="reports-raw-input"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={7}
            spellCheck={false}
            className="w-full min-w-0 rounded-md border border-hairline-strong bg-canvas p-3 font-mono text-[16px] text-ink focus:border-accent-border focus:outline-none sm:text-xs"
          />
        </Card>
        <Card>
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-mono font-semibold uppercase text-ink-muted">Redacted preview</span>
            <Badge className="border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]">
              {redacted.count} redacted
            </Badge>
          </div>
          <pre className="h-[164px] overflow-auto rounded-md border border-hairline bg-canvas p-3 font-mono text-xs text-[var(--verdict-safe-text)]">
            {redacted.out}
          </pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => downloadFile("techassist-report.md", `# Redacted Report\n\n\`\`\`\n${redacted.out}\n\`\`\`\n`, "text/markdown")}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export MD
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => downloadFile("techassist-report.html", `<pre>${redacted.out.replace(/</g, "&lt;")}</pre>`, "text/html")}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export HTML
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink">
            Generated Fix Script (PowerShell · Dry-Run Default)
          </h2>
          <Badge>executed: false</Badge>
        </div>
        <pre className="mt-3 overflow-x-auto rounded-md border border-hairline bg-canvas p-4 font-mono text-xs leading-6 text-ink">
          {dryRunScript}
        </pre>
      </Card>
    </div>
  );
}
