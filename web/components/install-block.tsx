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
    <div className="space-y-3">
      {COMMANDS.map((item, idx) => {
        const copied = copiedIdx === idx;
        return (
          <div
            key={item.cmd}
            className="flex items-center justify-between gap-3 rounded-md border border-white/[0.10] bg-canvas px-4 py-3"
          >
            <div className="min-w-0">
              <div className="text-[11px] text-zinc-400">{item.label}</div>
              <code className="mt-0.5 block overflow-x-auto font-mono text-xs text-zinc-100 sm:text-sm">
                <span className="mr-2 select-none text-[var(--accent)]">$</span>
                {item.cmd}
              </code>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(item.cmd, idx)}
              aria-label={`Copy command: ${item.cmd}`}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border border-white/[0.12] bg-surface px-2.5 font-mono text-[11px] text-zinc-200 transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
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
