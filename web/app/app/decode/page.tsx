"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import signatures from "@/lib/generated/signatures.json";

interface Sig {
  id: string;
  name: string;
  category: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  patterns: string[];
  root_cause: string;
  steps: string[];
  commands: string[];
}

const SAMPLES = [
  "Stop code: MEMORY_MANAGEMENT (0x0000001A)",
  "ModuleNotFoundError: No module named 'pandas'",
  "! [rejected] main -> main (non-fast-forward)",
  "RuntimeError: CUDA out of memory",
  "DNS_PROBE_FINISHED_NXDOMAIN",
  "OSError: [WinError 10048] EADDRINUSE",
];

function sevClass(s: Sig["severity"]) {
  if (s === "Critical") return "border-red-500/35 bg-red-500/10 text-red-400";
  if (s === "High") return "border-amber-500/30 bg-amber-500/10 text-amber-400";
  if (s === "Medium") return "border-sky-500/30 bg-sky-500/10 text-sky-400";
  return "border-emerald-500/30 bg-emerald-500/10 text-emerald-400";
}

export default function DecodePage() {
  const [text, setText] = useState(SAMPLES[0]);

  const matches = useMemo(() => {
    const t = text.trim();
    if (!t) return [];
    const out: Array<Sig & { hit: string }> = [];
    for (const sig of signatures as Sig[]) {
      for (const pat of sig.patterns) {
        try {
          const m = new RegExp(pat, "i").exec(t);
          if (m) {
            out.push({ ...sig, hit: m[0] });
            break;
          }
        } catch {
          // ignore malformed regex safely
        }
      }
    }
    return out;
  }, [text]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Badge className="mb-2">{(signatures as Sig[]).length} YAML-backed signatures · client-side</Badge>
      <h1 className="text-2xl font-semibold tracking-tight text-white">Error Log & Stop Code Decoder</h1>
      <p className="mt-1 text-xs text-zinc-400">
        Paste any Windows BSOD stop code, Python traceback, Git error, Docker error, or DNS message.
      </p>

      <div className="mt-5 flex flex-wrap gap-1.5">
        {SAMPLES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setText(s)}
            className="rounded-md border border-white/[0.08] bg-surface px-2.5 py-1 font-mono text-[11px] text-zinc-400 hover:border-white/20 hover:text-zinc-100"
          >
            {s}
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder="Paste raw error text or BSOD stop code..."
        className="mt-4 w-full rounded-xl border border-white/[0.08] bg-surface p-4 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-white/25 focus:outline-none"
      />

      {!text.trim() ? (
        <Card className="mt-6 text-center text-xs text-zinc-500">Paste an error message above to decode it.</Card>
      ) : matches.length === 0 ? (
        <Card className="mt-6 border-amber-500/25 bg-amber-500/[0.05] text-xs text-amber-300">
          No exact deterministic signature matched. Try the Ask Copilot tab for semantic retrieval.
        </Card>
      ) : (
        <div className="mt-6 space-y-4">
          {matches.map((m) => (
            <Card key={m.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-white">{m.name}</h2>
                <Badge className={sevClass(m.severity)}>{m.severity}</Badge>
              </div>
              <div className="mt-2 font-mono text-[11px] text-zinc-500">
                matched: <span className="text-zinc-200">{m.hit}</span> · category: {m.category}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                <span className="font-semibold text-white">Root cause: </span>
                {m.root_cause}
              </p>
              <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs text-zinc-400">
                {m.steps.map((st, i) => (
                  <li key={i}>{st}</li>
                ))}
              </ol>
              {m.commands.length > 0 && (
                <div className="mt-4 space-y-1.5">
                  {m.commands.map((c) => (
                    <pre key={c} className="overflow-x-auto rounded-lg border border-white/[0.06] bg-canvas px-3 py-2 font-mono text-xs text-zinc-200">
                      {c}
                    </pre>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
