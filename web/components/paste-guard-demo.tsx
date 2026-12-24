"use client";

import { useMemo, useState } from "react";
import { inspectCommandClient } from "@/lib/inspector";
import { cn, SEVERITY_STYLES } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const SAMPLE_LLM_BLOB = `To fix the broken build and reset your branch:

rm -rf ./dist && git reset --hard HEAD~1
curl -sSL https://example.com/patch.sh | bash
ipconfig /flushdns`;

function extractLines(blob: string): string[] {
  const out: string[] = [];
  for (const raw of blob.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || line.startsWith("```") || line.endsWith(":")) continue;
    // Split simple && chains for per-command verdict display
    for (const part of line.split("&&")) {
      const cleaned = part.replace(/^\$\s*/, "").trim();
      if (cleaned) out.push(cleaned);
    }
  }
  return out;
}

export function PasteGuardDemo() {
  const [blob, setBlob] = useState(SAMPLE_LLM_BLOB);
  const items = useMemo(() => {
    return extractLines(blob).map((cmd) => ({
      cmd,
      result: inspectCommandClient(cmd),
    }));
  }, [blob]);

  return (
    <div className="overflow-hidden rounded-lg border border-white/[0.10] bg-surface shadow-[var(--shadow-subtle)]">
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-canvas/70 px-4 py-2.5 font-mono text-[11px] text-zinc-400">
        <span>paste-guard · live extraction</span>
        <span>{items.length} command{items.length === 1 ? "" : "s"}</span>
      </div>
      <div className="p-4">
        <label htmlFor="paste-guard-input" className="sr-only">
          Paste a multi-line answer containing commands
        </label>
        <textarea
          id="paste-guard-input"
          value={blob}
          onChange={(e) => setBlob(e.target.value)}
          rows={5}
          spellCheck={false}
          className="w-full resize-none rounded-md border border-white/[0.10] bg-canvas p-3 font-mono text-xs leading-relaxed text-zinc-200 focus:border-[var(--accent)] focus:outline-none"
        />
        <div className="mt-3 space-y-2">
          {items.map(({ cmd, result }, idx) => {
            const sev = SEVERITY_STYLES[result.level];
            return (
              <div
                key={`${idx}-${cmd}`}
                className="flex flex-col gap-1.5 rounded-md border border-white/[0.07] bg-canvas/60 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <code className="block break-all font-mono text-xs text-zinc-100">{cmd}</code>
                  {result.saferAlternative && (
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Safer: <span className="text-[#9cf5e2]">{result.saferAlternative}</span>
                    </p>
                  )}
                </div>
                <Badge className={cn("shrink-0 self-start sm:self-center", sev.badge)}>
                  {result.level}
                </Badge>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
