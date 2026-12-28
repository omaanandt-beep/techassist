"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { CommandCheck } from "@/components/command-check";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { postLocalApi } from "@/lib/api";

const LazyPasteGuard = dynamic(
  () => import("@/components/paste-guard-demo").then((m) => m.PasteGuardDemo),
  {
    ssr: false,
    loading: () => (
      <Card className="animate-pulse">
        <div className="h-4 w-48 rounded bg-elevated" />
        <div className="mt-3 h-24 w-full rounded bg-elevated" />
      </Card>
    ),
  }
);

interface BlastResult {
  is_estimate: boolean;
  estimate_label: string;
  file_count: number;
  total_bytes: number;
  git_tracked_count: number;
  sample_paths: string[];
}

export default function CommandPage() {
  const [pasteVisible, setPasteVisible] = useState(false);
  const pasteSentinelRef = useRef<HTMLDivElement | null>(null);
  const [globPat, setGlobPat] = useState("core/*.py");
  const [blast, setBlast] = useState<BlastResult | null>(null);
  const [blastErr, setBlastErr] = useState<string | null>(null);
  const [blastLoading, setBlastLoading] = useState(false);

  useEffect(() => {
    const el = pasteSentinelRef.current;
    if (!el || pasteVisible) return;
    if (typeof IntersectionObserver === "undefined") {
      setPasteVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setPasteVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "120px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [pasteVisible]);

  async function runBlast() {
    setBlastLoading(true);
    setBlastErr(null);
    const res = await postLocalApi<BlastResult>("/api/blast-radius", { pattern: globPat });
    setBlastLoading(false);
    if (res.ok) setBlast(res.data);
    else setBlastErr(res.error);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <Badge className="mb-2 border-hairline-strong bg-accent text-accent-ink">
          Shared JSON rules · client-side + API
        </Badge>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Command Check, Paste-Guard &amp; Blast Radius
        </h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Inspect single commands token by token, audit pasted multi-line scripts, and preview read-only glob file counts.
        </p>
      </div>

      <CommandCheck />

      {/* Paste-Guard (deferred until scrolled into view & code-split) */}
      <section ref={pasteSentinelRef} className="min-w-0">
        <h2 className="mb-3 font-display text-xl font-bold text-ink">
          Paste-Guard (multi-command blob)
        </h2>
        {pasteVisible ? (
          <LazyPasteGuard />
        ) : (
          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-secondary">
              Scroll down or click to load the multi-command Paste-Guard analyzer.
            </p>
            <Button variant="outline" onClick={() => setPasteVisible(true)}>
              Load Paste-Guard
            </Button>
          </Card>
        )}
      </section>

      {/* Blast Radius */}
      <section className="min-w-0">
        <h2 className="font-display text-xl font-bold text-ink">
          Blast Radius (read-only glob estimate)
        </h2>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="blast-glob-input" className="sr-only">
            Glob pattern to estimate
          </label>
          <input
            id="blast-glob-input"
            value={globPat}
            onChange={(e) => setGlobPat(e.target.value)}
            placeholder="e.g. core/*.py or data/*.json"
            className="min-h-[44px] flex-1 rounded-sm border-2 border-hairline-strong bg-surface px-3.5 py-2 font-mono text-[16px] text-ink focus:border-accent-border focus:outline-none sm:text-sm"
          />
          <Button onClick={runBlast} disabled={blastLoading} className="shrink-0">
            {blastLoading ? "Estimating..." : "Estimate (read-only)"}
          </Button>
        </div>
        {blastLoading && (
          <Card className="mt-4 animate-pulse">
            <div className="h-4 w-48 rounded bg-elevated" />
            <div className="mt-3 h-8 w-full rounded bg-elevated" />
          </Card>
        )}
        {blastErr && (
          <p className="mt-3 rounded-md border border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--verdict-caution-text)]">
            {blastErr}
          </p>
        )}
        {!blastLoading && blast && (
          <Card className="mt-4">
            <div className="font-mono text-xs font-semibold text-[var(--verdict-caution-text)]">
              {blast.estimate_label}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-4 font-mono tabular-nums">
              <div>
                <div className="text-lg font-bold text-ink">{blast.file_count}</div>
                <div className="text-xs text-ink-muted">files</div>
              </div>
              <div>
                <div className="text-lg font-bold text-ink">{(blast.total_bytes / 1024).toFixed(1)} KB</div>
                <div className="text-xs text-ink-muted">total size</div>
              </div>
              <div>
                <div className="text-lg font-bold text-ink">{blast.git_tracked_count}</div>
                <div className="text-xs text-ink-muted">git-tracked</div>
              </div>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
