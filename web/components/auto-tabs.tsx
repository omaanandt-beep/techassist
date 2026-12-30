"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

type TabId = "hook" | "agents" | "github";

const TABS: Record<TabId, { label: string; lines: [string, string]; snippet: string }> = {
  hook: {
    label: "Terminal hook",
    lines: [
      "Warns you inside your terminal before a risky command runs.",
      "Works in bash, zsh, and PowerShell. Easy to remove anytime.",
    ],
    snippet: "techassist hook install",
  },
  agents: {
    label: "AI agents",
    lines: [
      "Connects to Claude Code, Cursor, and Antigravity.",
      "Checks every command before your coding assistant runs it.",
    ],
    snippet: `{
  "mcpServers": {
    "techassist": {
      "command": "techassist",
      "args": ["mcp"]
    }
  }
}`,
  },
  github: {
    label: "GitHub pull requests",
    lines: [
      "Scans changed scripts and code blocks on every pull request.",
      "Posts a clear comment right where your team reviews code.",
    ],
    snippet: `- uses: omaanandt-beep/techassist@main
  with:
    fail-on-dangerous: "true"`,
  },
};

export function AutoTabs() {
  const [tab, setTab] = useState<TabId>("hook");
  const [copied, setCopied] = useState(false);

  const current = TABS[tab];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-hairline bg-surface shadow-[var(--shadow-card)]">
      <div
        role="tablist"
        aria-label="Automatic protection options"
        className="flex flex-wrap gap-1 border-b border-hairline bg-elevated p-2"
      >
        {(Object.keys(TABS) as TabId[]).map((id) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(id);
                setCopied(false);
              }}
              className={cn(
                "min-h-[44px] flex-1 rounded-lg px-3 text-xs font-semibold transition-colors sm:flex-none sm:text-sm",
                active
                  ? "bg-accent text-accent-ink"
                  : "text-ink-secondary hover:bg-surface hover:text-ink"
              )}
            >
              {TABS[id].label}
            </button>
          );
        })}
      </div>

      <div className="space-y-3 p-5">
        <div className="space-y-1 text-sm text-ink-secondary">
          <p>{current.lines[0]}</p>
          <p>{current.lines[1]}</p>
        </div>

        <div className="flex items-start justify-between gap-3 rounded-xl border border-hairline bg-canvas p-3.5">
          <pre className="min-w-0 flex-1 overflow-x-auto font-mono text-xs leading-relaxed text-ink">
            <code>{current.snippet}</code>
          </pre>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-hairline-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-elevated"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--verdict-safe-text)]" aria-hidden="true" />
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
      </div>
    </div>
  );
}
