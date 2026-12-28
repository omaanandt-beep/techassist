"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

const COMMANDS = [
  { label: "Install CLI (recommended)", cmd: "pipx install techassist" },
  { label: "Check a command before running", cmd: 'techassist check "rm -rf ./tmp_build"' },
  { label: "Launch local studio on 127.0.0.1:8000", cmd: "techassist serve" },
];

export function InstallBlock() {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopy = async (cmd: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1600);
    } catch {
      setCopiedIdx(null);
    }
  };

  return (
    <div className="min-w-0 space-y-3">
      {COMMANDS.map((item, idx) => {
        const copied = copiedIdx === idx;
        return (
          <div
            key={item.cmd}
            className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-hairline-strong bg-surface px-4 py-3 shadow-[var(--shadow-card)]"
          >
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-ink-muted">{item.label}</div>
              <code className="mt-1 block font-mono text-xs font-semibold text-ink wrap-anywhere sm:text-sm">
                <span className="mr-2 select-none text-[var(--accent-text)]">$</span>
                {item.cmd}
              </code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(item.cmd, idx)}
              aria-label={`Copy command: ${item.cmd}`}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-sm border border-hairline-strong bg-elevated px-3 font-mono text-xs font-semibold text-ink transition-colors hover:bg-accent hover:text-accent-ink"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
        );
      })}
      <span className="sr-only" aria-live="polite">
        {copiedIdx !== null ? "Command copied to clipboard" : ""}
      </span>
    </div>
  );
}
