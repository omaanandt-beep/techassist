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
    [/(password|token|secret|api_key)\s*([=:])\s*['"]?[^\s'",;&]+['"]?/gi, "$1$2[REDACTED]"],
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
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <Badge className="mb-2 border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          Secret redaction + dry-run default
        </Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Redacted Reports & Fix Script Bundles</h1>
        <p className="mt-1 text-xs text-zinc-400">
          Strip API keys, tokens, emails, and local usernames before exporting — and generate dry-run scripts that are never auto-executed.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <div className="mb-2 text-xs font-medium text-zinc-300">Raw diagnostic input</div>
          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            rows={7}
            className="w-full rounded-lg border border-white/[0.08] bg-canvas p-3 font-mono text-xs text-zinc-200 focus:outline-none"
          />
        </Card>
        <Card>
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-300">Redacted preview</span>
            <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-400">{redacted.count} redacted</Badge>
          </div>
          <pre className="h-[164px] overflow-auto rounded-lg border border-white/[0.08] bg-canvas p-3 font-mono text-xs text-emerald-300">
            {redacted.out}
          </pre>
          <div className="mt-3 flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => downloadFile("techassist-report.md", `# Redacted Report\n\n\`\`\`\n${redacted.out}\n\`\`\`\n`, "text/markdown")}
            >
              <Download className="h-3.5 w-3.5" /> Export MD
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => downloadFile("techassist-report.html", `<pre>${redacted.out.replace(/</g, "&lt;")}</pre>`, "text/html")}
            >
              <Download className="h-3.5 w-3.5" /> Export HTML
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white">Generated Fix Script (PowerShell · Dry-Run Default)</h2>
          <Badge>executed: false</Badge>
        </div>
        <pre className="mt-3 overflow-x-auto rounded-lg border border-white/[0.06] bg-canvas p-4 font-mono text-xs leading-6 text-zinc-300">
          {dryRunScript}
        </pre>
      </Card>
    </div>
  );
}
