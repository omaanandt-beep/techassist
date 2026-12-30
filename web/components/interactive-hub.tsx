"use client";

import { useState } from "react";
import { ShieldAlert, Terminal, Layers, Bot, Gamepad2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface HubTab {
  id: string;
  label: string;
  icon: React.ReactNode;
  content: React.ReactNode;
}

export function InteractiveHub({
  attackSplit,
  terminalReplay,
  appleShowcase,
  agentGuard,
  dangerQuiz,
}: {
  attackSplit: React.ReactNode;
  terminalReplay: React.ReactNode;
  appleShowcase: React.ReactNode;
  agentGuard: React.ReactNode;
  dangerQuiz: React.ReactNode;
}) {
  const tabs: HubTab[] = [
    {
      id: "split",
      label: "Attack → Blocked",
      icon: <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />,
      content: attackSplit,
    },
    {
      id: "replay",
      label: "Hook Replay",
      icon: <Terminal className="h-3.5 w-3.5" aria-hidden="true" />,
      content: terminalReplay,
    },
    {
      id: "tour",
      label: "Product Tour",
      icon: <Layers className="h-3.5 w-3.5" aria-hidden="true" />,
      content: appleShowcase,
    },
    {
      id: "mcp",
      label: "AI Agent (MCP)",
      icon: <Bot className="h-3.5 w-3.5" aria-hidden="true" />,
      content: agentGuard,
    },
    {
      id: "quiz",
      label: "Mini Game",
      icon: <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />,
      content: dangerQuiz,
    },
  ];

  const [activeId, setActiveId] = useState("split");
  const current = tabs.find((t) => t.id === activeId) ?? tabs[0];

  return (
    <section
      id="explore"
      aria-label="Interactive feature explorer"
      className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6 sm:py-12"
    >
      <div className="mb-5 text-center">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-text">
          Interactive lab — zero endless scrolling
        </p>
        <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Explore every feature in one place.
        </h2>
      </div>

      {/* Crisp centered segmented pill switcher */}
      <div className="mx-auto mb-6 flex max-w-fit flex-wrap items-center justify-center gap-1 rounded-2xl border border-hairline bg-surface p-1.5 shadow-[var(--shadow-card)]">
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveId(tab.id)}
              aria-pressed={active}
              className={cn(
                "inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-all active:scale-95 sm:text-xs",
                active
                  ? "bg-accent text-accent-ink shadow-sm"
                  : "text-ink-secondary hover:bg-elevated hover:text-ink"
              )}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Single stage container (replaces 5 giant stacked sections) */}
      <div
        key={current.id}
        className="animate-stage-in rounded-2xl border border-hairline bg-surface/40 shadow-[var(--shadow-card)] [&>section]:!py-6 [&>section]:!mt-0 [&>div]:!py-6"
      >
        {current.content}
      </div>
    </section>
  );
}
