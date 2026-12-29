"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldAlert, Clock, FileCode2, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type ChapterId = "guard" | "timeline" | "undo";

const CHAPTERS: Array<{
  id: ChapterId;
  label: string;
  eyebrow: string;
  title: string;
  copy: string;
  ctaLabel: string;
  ctaHref: string;
  icon: typeof ShieldAlert;
}> = [
  {
    id: "guard",
    label: "Command Guard",
    eyebrow: "Sub-millisecond parsing",
    title: "Deobfuscates tricks before you hit Enter.",
    copy: "PowerShell backticks, caret escapes, base64 pipes, and cloud wipes are tokenized locally in your browser and terminal — returning deterministic verdicts every single time.",
    ctaLabel: "Open Command Studio",
    ctaHref: "/app/command/",
    icon: ShieldAlert,
  },
  {
    id: "timeline",
    label: "Time Machine",
    eyebrow: "Read-only Windows forensics",
    title: "Rewind 10 minutes before the crash.",
    copy: "Lines up Event ID 1001 BugChecks, driver resets, and minimal minidump headers into a single human-readable timeline — without touching a single system setting.",
    ctaLabel: "Explore Sample Scan",
    ctaHref: "/app/scan/",
    icon: Clock,
  },
  {
    id: "undo",
    label: "Fix With Undo",
    eyebrow: "Dry-run by default",
    title: "Every fix ships with an escape hatch.",
    copy: "Generated PowerShell and Bash bundles preview every step in dry-run mode first, attach a rollback script, and seal the output with a SHA-256 receipt (executed: false).",
    ctaLabel: "Try Redacted Reports",
    ctaHref: "/app/reports/",
    icon: FileCode2,
  },
];

function StageVisual({ active }: { active: ChapterId }) {
  if (active === "guard") {
    return (
      <div className="space-y-3 animate-stage-in">
        <div className="flex items-center justify-between border-b border-hairline pb-3 font-mono text-xs text-ink-muted">
          <span>stage · deobfuscation pipeline</span>
          <span className="inline-flex items-center gap-1.5 text-[var(--verdict-dangerous-text)] font-bold">
            <span className="h-2 w-2 rounded-full bg-[var(--verdict-dangerous-dot)] animate-pulse" aria-hidden="true" />
            INTERCEPTED
          </span>
        </div>
        <div className="rounded-md border border-hairline bg-canvas p-3.5 font-mono text-xs">
          <div className="text-[11px] uppercase tracking-wider text-ink-muted">Raw pasted input</div>
          <code className="mt-1 block text-ink wrap-anywhere">Remo`ve-Item -Rec`urse -Force C:\temp</code>
        </div>
        <div className="flex items-center justify-center text-ink-muted" aria-hidden="true">
          <Sparkles className="h-4 w-4 text-[var(--accent-text)]" />
        </div>
        <div className="rounded-md border-2 border-[var(--verdict-dangerous-border)] bg-[var(--verdict-dangerous-bg)] p-3.5 font-mono text-xs text-[var(--verdict-dangerous-text)]">
          <div className="text-[11px] font-bold uppercase tracking-wider">Normalized verdict · DANGEROUS</div>
          <code className="mt-1 block font-bold wrap-anywhere">Remove-Item -Recurse -Force C:\temp</code>
          <div className="mt-2 text-xs opacity-90">Safer: Append `-WhatIf` first to preview targets.</div>
        </div>
      </div>
    );
  }

  if (active === "timeline") {
    const events = [
      { t: "T-09m 42s", badge: "WARN", cls: "bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]", msg: "nvlddmkm.sys display adapter reset requested" },
      { t: "T-04m 18s", badge: "WARN", cls: "bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]", msg: "PCI\\VEN_10DE idle state transition failed" },
      { t: "T-00m 00s", badge: "CRIT", cls: "bg-[var(--verdict-dangerous-bg)] text-[var(--verdict-dangerous-text)]", msg: "BugCheck 0x00000116 · VIDEO_TDR_FAILURE" },
    ];
    return (
      <div className="space-y-3 animate-stage-in">
        <div className="flex items-center justify-between border-b border-hairline pb-3 font-mono text-xs text-ink-muted">
          <span>crash-time-machine</span>
          <span className="rounded-full border border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--verdict-caution-text)]">
            sample data
          </span>
        </div>
        <ol className="space-y-2.5">
          {events.map((ev) => (
            <li key={ev.t} className="flex items-start gap-3 rounded-md border border-hairline bg-canvas p-3 text-xs">
              <span className="shrink-0 font-mono font-semibold text-ink-muted">{ev.t}</span>
              <span className={cn("shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-bold", ev.cls)}>
                {ev.badge}
              </span>
              <span className="min-w-0 font-medium text-ink wrap-anywhere">{ev.msg}</span>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="space-y-3 animate-stage-in">
      <div className="flex items-center justify-between border-b border-hairline pb-3 font-mono text-xs text-ink-muted">
        <span>fix-dns-reset.ps1</span>
        <span className="inline-flex items-center gap-1 font-bold text-[var(--verdict-safe-text)]">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          executed: false
        </span>
      </div>
      <div className="rounded-md border border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] p-3.5 font-mono text-xs text-[var(--verdict-safe-text)]">
        <div className="text-[11px] font-bold uppercase tracking-wider">Dry-run bundle + rollback</div>
        <pre tabIndex={0} aria-label="Dry-run fix bundle preview" className="mt-2 overflow-x-auto leading-relaxed">{`param([switch]$Execute)
$DryRun = -not $Execute
if ($DryRun) { Write-Host "[DRY-RUN] Clear-DnsClientCache" }
# Rollback: Set-DnsClientServerAddress -ResetServerAddresses
# Receipt:  sha256:9f2c...b41a (example)`}</pre>
      </div>
    </div>
  );
}

export function AppleShowcase() {
  const [active, setActive] = useState<ChapterId>("guard");
  const current = CHAPTERS.find((c) => c.id === active)!;
  const activeIdx = CHAPTERS.findIndex((c) => c.id === active);

  return (
    <section className="border-t border-hairline py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">
            Interactive Tour
          </div>
          <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Designed to be felt, not just read.
          </h2>
        </div>

        {/* Apple-style segmented pill switcher with sliding highlight */}
        <div className="mx-auto mt-8 flex max-w-xl justify-center">
          <div
            role="tablist"
            aria-label="TechAssist feature chapters"
            className="relative grid w-full grid-cols-3 rounded-full border-2 border-hairline-strong bg-elevated p-1"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1 top-1 rounded-full border border-hairline-strong bg-accent shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: "calc((100% - 8px) / 3)",
                left: "4px",
                transform: `translateX(${activeIdx * 100}%)`,
              }}
            />
            {CHAPTERS.map((ch) => {
              const isSelected = ch.id === active;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActive(ch.id)}
                  className={cn(
                    "relative z-10 min-h-[44px] rounded-full px-2 font-mono text-[11px] font-bold transition-colors sm:text-xs",
                    isSelected ? "text-accent-ink" : "text-ink-secondary hover:text-ink"
                  )}
                >
                  {ch.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Stage */}
        <div
          role="tabpanel"
          className="mt-8 grid items-center gap-8 rounded-2xl border-2 border-hairline-strong bg-surface p-6 shadow-[6px_6px_0_var(--border-strong)] sm:p-10 lg:grid-cols-12"
        >
          <div className="min-w-0 lg:col-span-5">
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--accent-text)]">
              {current.eyebrow}
            </div>
            <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {current.title}
            </h3>
            <p className="mt-3 text-base leading-relaxed text-ink-secondary">
              {current.copy}
            </p>
            <Link
              href={current.ctaHref}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full border-2 border-hairline-strong bg-ink px-5 font-mono text-xs font-bold text-canvas transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              {current.ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="min-w-0 rounded-xl border border-hairline bg-elevated/50 p-4 sm:p-6 lg:col-span-7">
            <StageVisual active={active} />
          </div>
        </div>
      </div>
    </section>
  );
}
