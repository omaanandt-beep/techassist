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
  if (s === "Critical")
    return "border-[var(--verdict-dangerous-border)] bg-[var(--verdict-dangerous-bg)] text-[var(--verdict-dangerous-text)]";
  if (s === "High")
    return "border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]";
  if (s === "Medium")
    return "border-[var(--verdict-admin-border)] bg-[var(--verdict-admin-bg)] text-[var(--verdict-admin-text)]";
  return "border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]";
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
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Badge className="mb-2 border-hairline-strong bg-accent text-accent-ink">
        {(signatures as Sig[]).length} YAML-backed signatures · client-side
      </Badge>
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
        Error Log &amp; Stop Code Decoder
      </h1>
      <p className="mt-1.5 text-sm text-ink-secondary">
        Paste any Windows BSOD stop code, Python traceback, Git error, Docker error, or DNS message.
      </p>

      <div className="mt-5 flex flex-wrap gap-2">
        {SAMPLES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setText(s)}
            className="min-h-[40px] max-w-full rounded-sm border border-hairline bg-surface px-3 py-1.5 text-left font-mono text-xs text-ink wrap-anywhere hover:border-hairline-strong hover:bg-elevated"
          >
            {s}
          </button>
        ))}
      </div>

      <label htmlFor="decode-input" className="sr-only">
        Error text or stop code
      </label>
      <textarea
        id="decode-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder="Paste raw error text or BSOD stop code..."
        className="mt-4 w-full min-w-0 rounded-md border-2 border-hairline-strong bg-surface p-4 font-mono text-[16px] text-ink placeholder:text-ink-muted focus:border-accent-border focus:outline-none sm:text-xs"
      />

      {!text.trim() ? (
        <Card className="mt-6 text-center text-sm text-ink-muted">
          Paste an error message above to decode it.
        </Card>
      ) : matches.length === 0 ? (
        <Card className="mt-6 border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-sm text-[var(--verdict-caution-text)]">
          No exact deterministic signature matched. Try the Ask tab for semantic retrieval.
        </Card>
      ) : (
        <div className="mt-6 space-y-4">
          {matches.map((m) => (
            <Card key={m.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-ink">{m.name}</h2>
                <Badge className={sevClass(m.severity)}>{m.severity}</Badge>
              </div>
              <div className="mt-2 font-mono text-xs text-ink-muted wrap-anywhere">
                matched: <span className="font-semibold text-ink">{m.hit}</span> · category: {m.category}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink">
                <span className="font-bold">Root cause: </span>
                {m.root_cause}
              </p>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-ink-secondary">
                {m.steps.map((st, i) => (
                  <li key={i} className="wrap-anywhere">{st}</li>
                ))}
              </ol>
              {m.commands.length > 0 && (
                <div className="mt-4 space-y-1.5">
                  {m.commands.map((c) => (
                    <pre
                      key={c}
                      className="overflow-x-auto rounded-md border border-hairline bg-canvas px-3 py-2 font-mono text-xs text-ink"
                    >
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
