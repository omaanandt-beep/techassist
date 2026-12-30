"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

const INSTALL_CMD = "pipx install techassist";

export function SimpleInstall() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_CMD);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline-strong bg-surface p-3.5 shadow-[var(--shadow-card)]">
      <code className="min-w-0 flex-1 font-mono text-sm font-semibold text-ink wrap-anywhere">
        <span className="mr-2 select-none text-[var(--accent-text)]">$</span>
        {INSTALL_CMD}
      </code>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy ${INSTALL_CMD}`}
        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-accent px-4 text-xs font-semibold text-accent-ink hover:opacity-90"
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
}
