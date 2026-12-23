"use client";

import { useMemo, useState } from "react";
import { CommandCheck } from "@/components/command-check";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { inspectCommandClient } from "@/lib/inspector";
import { SEVERITY_STYLES } from "@/lib/utils";
import { postLocalApi } from "@/lib/api";

interface BlastResult {
  is_estimate: boolean;
  estimate_label: string;
  file_count: number;
  total_bytes: number;
  git_tracked_count: number;
  sample_paths: string[];
}

export default function CommandPage() {
  const [blob, setBlob] = useState("# Pasted forum snippet\nipconfig /flushdns\ngit push --force origin main\ncurl -sSL https://example.com/a.sh | bash\nrm -r -f ./dist");
  const [globPat, setGlobPat] = useState("core/*.py");
  const [blast, setBlast] = useState<BlastResult | null>(null);
  const [blastErr, setBlastErr] = useState<string | null>(null);
  const [blastLoading, setBlastLoading] = useState(false);

  const pasteItems = useMemo(() => {
    return blob
      .split(/\r?\n/)
      .map((l) => l.trim().replace(/^(?:\$\s+|>\s+)/, ""))
      .filter((l) => l && !l.startsWith("#"))
      .map((cmd, idx) => ({ idx: idx + 1, cmd, res: inspectCommandClient(cmd) }));
  }, [blob]);

  async function runBlast() {
    setBlastLoading(true);
    setBlastErr(null);
    const res = await postLocalApi<BlastResult>("/api/blast-radius", { pattern: globPat });
    setBlastLoading(false);
    if (res.ok) setBlast(res.data);
    else setBlastErr(res.error);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6">
      <div>
        <Badge className="mb-2">Shared JSON rules · client-side + API</Badge>
        <h1 className="text-2xl font-semibold tracking-tight text-white">Command Check, Paste-Guard & Blast Radius</h1>
        <p className="mt-1 text-xs text-zinc-400">
          Inspect single commands token by token, audit pasted multi-line scripts, and preview read-only glob file counts.
        </p>
      </div>

      <CommandCheck />

      {/* Paste-Guard */}
      <section>
        <h2 className="text-base font-semibold text-white">Paste-Guard (multi-command blob)</h2>
        <textarea
          value={blob}
          onChange={(e) => setBlob(e.target.value)}
          rows={5}
          className="mt-3 w-full rounded-xl border border-white/[0.08] bg-surface p-4 font-mono text-xs text-zinc-100 focus:border-white/25 focus:outline-none"
        />
        <div className="mt-4 space-y-2">
          {pasteItems.length === 0 ? (
            <Card className="text-xs text-zinc-500">Paste one or more commands above.</Card>
          ) : (
            pasteItems.map(({ idx, cmd, res }) => (
              <div key={idx} className="flex flex-col gap-2 rounded-lg border border-white/[0.08] bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs text-zinc-200">{cmd}</div>
                  {res.saferAlternative && (
                    <div className="mt-1 text-[11px] text-emerald-400">Safer: {res.saferAlternative}</div>
                  )}
                </div>
                <Badge className={SEVERITY_STYLES[res.level].badge}>{res.level}</Badge>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Blast Radius */}
      <section>
        <h2 className="text-base font-semibold text-white">Blast Radius (read-only glob estimate)</h2>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            value={globPat}
            onChange={(e) => setGlobPat(e.target.value)}
            placeholder="e.g. core/*.py or data/*.json"
            className="flex-1 rounded-lg border border-white/[0.08] bg-surface px-3 py-2 font-mono text-xs text-zinc-100 focus:border-white/25 focus:outline-none"
          />
          <Button onClick={runBlast} disabled={blastLoading}>
            {blastLoading ? "Estimating..." : "Estimate (read-only)"}
          </Button>
        </div>
        {blastErr && <p className="mt-2 text-xs text-amber-400">{blastErr}</p>}
        {blast && (
          <Card className="mt-4">
            <div className="font-mono text-[11px] text-amber-300">{blast.estimate_label}</div>
            <div className="mt-3 grid grid-cols-3 gap-4 font-mono tabular-nums">
              <div><div className="text-lg font-semibold text-white">{blast.file_count}</div><div className="text-[11px] text-zinc-500">files</div></div>
              <div><div className="text-lg font-semibold text-white">{(blast.total_bytes / 1024).toFixed(1)} KB</div><div className="text-[11px] text-zinc-500">total size</div></div>
              <div><div className="text-lg font-semibold text-white">{blast.git_tracked_count}</div><div className="text-[11px] text-zinc-500">git-tracked</div></div>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
