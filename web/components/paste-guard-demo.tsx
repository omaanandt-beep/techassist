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
    <div className="min-w-0 overflow-hidden rounded-lg border-2 border-hairline-strong bg-surface shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-elevated px-4 py-2.5 font-mono text-xs font-semibold text-ink-secondary">
        <span>paste-guard · live extraction</span>
        <span>{items.length} command{items.length === 1 ? "" : "s"}</span>
      </div>
      <div className="min-w-0 p-4 sm:p-5">
        <label htmlFor="paste-guard-input" className="sr-only">
          Paste a multi-line answer containing commands
        </label>
        <textarea
          id="paste-guard-input"
          value={blob}
          onChange={(e) => setBlob(e.target.value)}
          rows={5}
          spellCheck={false}
          className="w-full min-w-0 resize-none rounded-md border border-hairline-strong bg-canvas p-3 font-mono text-[16px] leading-relaxed text-ink focus:border-accent-border focus:outline-none sm:text-xs"
        />
        <div className="mt-3 space-y-2">
          {items.map(({ cmd, result }, idx) => {
            const sev = SEVERITY_STYLES[result.level];
            return (
              <div
                key={`${idx}-${cmd}`}
                className="flex min-w-0 flex-col gap-2 rounded-md border border-hairline bg-canvas px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <code className="block font-mono text-xs font-medium text-ink wrap-anywhere">
                    {cmd}
                  </code>
                  {result.saferAlternative && (
                    <p className="mt-1 text-xs text-ink-secondary wrap-anywhere">
                      <strong>Safer:</strong> {result.saferAlternative}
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
