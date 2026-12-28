"use client";

import { useState } from "react";
import { Check, Copy, ShieldAlert, Bot, Ban } from "lucide-react";
import { cn } from "@/lib/utils";

type AgentId = "claude" | "cursor" | "antigravity";

const AGENTS: Record<AgentId, { label: string; file: string; snippet: string }> = {
  claude: {
    label: "Claude Code",
    file: "claude mcp add / .mcp.json",
    snippet: `{
  "mcpServers": {
    "techassist": {
      "command": "techassist",
      "args": ["mcp"]
    }
  }
}`,
  },
  cursor: {
    label: "Cursor",
    file: ".cursor/mcp.json",
    snippet: `{
  "mcpServers": {
    "techassist": {
      "command": "techassist",
      "args": ["mcp"]
    }
  }
}`,
  },
  antigravity: {
    label: "Antigravity",
    file: "mcp_config.json",
    snippet: `{
  "mcpServers": {
    "techassist": {
      "command": "techassist",
      "args": ["mcp"]
    }
  }
}`,
  },
};

const STEPS = [
  { num: "01", title: "Install", desc: "pipx install techassist (slim core, zero cloud APIs)." },
  { num: "02", title: "Add MCP config", desc: "Paste the 6-line snippet into Claude Code, Cursor, or Antigravity." },
  { num: "03", title: "Done", desc: "Your agent calls check_command before executing shell commands." },
];

export function AgentGuardSection() {
  const [agent, setAgent] = useState<AgentId>("claude");
  const [copied, setCopied] = useState(false);

  const current = AGENTS[agent];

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
    <section className="border-y border-hairline bg-elevated/70 py-14 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          {/* Left: Heading + 3-step setup */}
          <div className="min-w-0 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-accent px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-accent-ink">
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              MCP Safety Layer
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Protect your AI coding agent.
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-ink-secondary">
              Give Claude Code, Cursor, or Antigravity a deterministic safety check before they run destructive shell commands on your machine.
            </p>

            {/* 3 steps */}
            <ol className="mt-6 space-y-3">
              {STEPS.map((step) => (
                <li
                  key={step.num}
                  className="flex min-w-0 items-start gap-3.5 rounded-md border border-hairline bg-surface p-4"
                >
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-hairline-strong bg-accent font-mono text-xs font-bold text-accent-ink">
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-base font-bold text-ink">{step.title}</div>
                    <p className="mt-0.5 text-sm text-ink-secondary wrap-anywhere">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>

            {/* Animated interception mockup */}
            <div
              className="mt-5 overflow-hidden rounded-md border-2 border-[var(--verdict-dangerous-border)] bg-surface"
              aria-label="Example of a dangerous command being blocked by TechAssist MCP"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-[var(--verdict-dangerous-bg)] px-3.5 py-2 font-mono text-xs font-semibold text-[var(--verdict-dangerous-text)]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  techassist.check_command intercepted
                </span>
                <span className="animate-block-flash inline-flex items-center gap-1 rounded-sm border border-[var(--verdict-dangerous-border)] bg-surface px-2 py-0.5 text-[11px] font-bold">
                  <Ban className="h-3 w-3" aria-hidden="true" />
                  BLOCKED
                </span>
              </div>
              <div className="space-y-2 p-3.5 font-mono text-xs">
                <div className="text-ink-muted">agent proposed:</div>
                <code className="block rounded-sm border border-hairline bg-canvas px-3 py-2 text-ink wrap-anywhere">
                  aws s3 rb s3://prod-backups --force
                </code>
                <div className="text-[var(--verdict-dangerous-text)] font-semibold">
                  verdict: DANGEROUS · Cloud CLI invokes destructive operation (rb). Wait for human approval.
                </div>
              </div>
            </div>
          </div>

          {/* Right: Copyable MCP config tabs */}
          <div className="min-w-0 lg:col-span-6 lg:pt-8">
            <div className="overflow-hidden rounded-lg border-2 border-hairline-strong bg-surface shadow-[4px_4px_0_var(--border-strong)]">
              <div className="flex flex-wrap items-center gap-1.5 border-b border-hairline bg-elevated px-3 py-2.5">
                {(Object.keys(AGENTS) as AgentId[]).map((id) => {
                  const active = agent === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setAgent(id);
                        setCopied(false);
                      }}
                      className={cn(
                        "min-h-[44px] rounded-sm border px-3 font-mono text-xs font-semibold transition-colors",
                        active
                          ? "border-hairline-strong bg-accent text-accent-ink"
                          : "border-transparent text-ink-secondary hover:bg-surface hover:text-ink"
                      )}
                    >
                      {AGENTS[id].label}
                    </button>
                  );
                })}
              </div>

              <div className="p-4 sm:p-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-ink-muted">{current.file}</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-hairline-strong bg-elevated px-3 font-mono text-xs font-semibold text-ink hover:bg-accent hover:text-accent-ink"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy config
                      </>
                    )}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-md border border-hairline bg-canvas p-4 font-mono text-xs leading-relaxed text-ink">
                  <code>{current.snippet}</code>
                </pre>
                <p className="mt-3 text-xs leading-relaxed text-ink-muted">
                  Exposes <code className="font-mono text-ink">check_command</code>, <code className="font-mono text-ink">check_blob</code>, and <code className="font-mono text-ink">decode_error</code> over stdio. Never executes checked commands.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
