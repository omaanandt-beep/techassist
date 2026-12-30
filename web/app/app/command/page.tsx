import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Command Security Studio",
  description:
    "Inspect shell and PowerShell commands token by token, audit multi-line scripts with Paste-Guard, and estimate read-only Blast Radius.",
};
import { ArrowLeft } from "lucide-react";
import { CommandCheck } from "@/components/command-check";
import { DeferredPasteGuard, BlastRadiusClient } from "@/components/command-extras";
import { Badge } from "@/components/ui/badge";

export default function CommandPage() {
  return (
    <div className="space-y-8">
      <div className="spotlight-card rounded-xl border border-hairline bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-md border border-hairline bg-elevated px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink md:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Home
            </Link>
            <Badge className="border-accent-border bg-accent-soft text-accent-text">
              v0.4.2 · Client-side parity · Never executes
            </Badge>
          </div>
          <span className="font-mono text-[11px] text-ink-muted">
            Press <kbd className="rounded border border-hairline bg-elevated px-1.5 py-0.5">Ctrl+K</kbd> to jump anywhere
          </span>
        </div>
        <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Command Security Studio
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-secondary">
          Inspect shell and PowerShell commands token by token, audit pasted multi-line scripts with Paste-Guard,
          and estimate read-only glob file counts with Blast Radius.
        </p>
      </div>

      <section aria-label="Single command inspector">
        <CommandCheck />
      </section>

      <section aria-label="Multi-line paste guard" className="spotlight-card rounded-xl border border-hairline bg-surface p-4 sm:p-6">
        <h2 className="font-display text-lg font-bold text-ink">Multi-Line Paste-Guard</h2>
        <p className="mb-4 mt-1 text-xs text-ink-secondary">
          Paste a full script or AI answer to analyze every command line independently.
        </p>
        <DeferredPasteGuard />
      </section>

      <section aria-label="Blast radius estimator" className="spotlight-card rounded-xl border border-hairline bg-surface p-4 sm:p-6">
        <h2 className="font-display text-lg font-bold text-ink">Read-Only Blast Radius</h2>
        <p className="mb-4 mt-1 text-xs text-ink-secondary">
          Preview file counts and sizes affected by a glob pattern when connected to the local backend (`127.0.0.1:8000`).
        </p>
        <BlastRadiusClient />
      </section>
    </div>
  );
}
