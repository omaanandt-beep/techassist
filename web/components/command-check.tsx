"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldCheck, ShieldAlert, AlertTriangle, Terminal, Sparkles } from "lucide-react";
import { inspectCommandClient } from "@/lib/inspector";
import { cn, SEVERITY_STYLES, type RiskLevel } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const PRESETS = [
  "rm -r -f ./build",
  "Remo`ve-Item -Recurse -Force C:\\temp",
  "git push --force origin main",
  "curl -sSL https://example.com/a.sh | bash",
  "sfc /scannow",
  "ipconfig /flushdns",
];

function VerdictIcon({ level }: { level: RiskLevel }) {
  if (level === "DANGEROUS") return <ShieldAlert className="h-4 w-4 text-red-400" />;
  if (level === "CAUTION") return <AlertTriangle className="h-4 w-4 text-amber-400" />;
  if (level === "ADMIN") return <Terminal className="h-4 w-4 text-sky-400" />;
  return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
}

export function CommandCheck({
  initialCommand = "Remo`ve-Item -Recurse -Force C:\\temp",
  compact = false,
}: {
  initialCommand?: string;
  compact?: boolean;
}) {
  const [input, setInput] = useState(initialCommand);
  const result = useMemo(() => inspectCommandClient(input), [input]);
  const sev = SEVERITY_STYLES[result.level];

  return (
    <div className="rounded-xl border border-white/[0.10] bg-surface shadow-2xl shadow-black/40">
      {/* Terminal chrome */}
      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
          <span className="h-2 w-2 rounded-full bg-zinc-700" />
          <span className="h-2 w-2 rounded-full bg-zinc-700" />
          <span className="h-2 w-2 rounded-full bg-zinc-700" />
          <span className="ml-2">command-check · shared rules JSON · client-side</span>
        </div>
        <Badge className={sev.badge}>
          <span className={cn("h-1.5 w-1.5 rounded-full", sev.dot)} />
          {result.level}
        </Badge>
      </div>

      {/* Input */}
      <div className="p-4">
        <label htmlFor="live-command-input" className="sr-only">
          Command to inspect
        </label>
        <div className="flex items-center gap-2.5 rounded-lg border border-white/[0.08] bg-canvas px-3 py-2.5 focus-within:border-white/25">
          <span className="select-none font-mono text-xs text-zinc-500">$</span>
          <input
            id="live-command-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste any shell, PowerShell, CMD, or Git command..."
            className="w-full bg-transparent font-mono text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
            spellCheck={false}
          />
        </div>

        {/* Presets */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {PRESETS.slice(0, compact ? 4 : 6).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setInput(preset)}
              className="rounded-md border border-white/[0.07] bg-white/[0.02] px-2 py-1 font-mono text-[11px] text-zinc-400 transition-colors hover:border-white/20 hover:text-zinc-100"
            >
              {preset}
            </button>
          ))}
        </div>

        {/* Token-by-token Framer Motion highlight */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-500">
            <span className="font-mono uppercase tracking-wider">Token Analysis</span>
            <span className="font-mono">{result.parseOk ? "parsed cleanly" : "unparseable → CAUTION"}</span>
          </div>
          <div className="flex min-h-[42px] flex-wrap items-center gap-1.5 rounded-lg border border-white/[0.06] bg-canvas/70 p-2.5">
            {result.tokens.length === 0 ? (
              <span className="font-mono text-xs text-zinc-600">Enter a command to inspect tokens...</span>
            ) : (
              <AnimatePresence mode="popLayout">
                {result.tokens.map((tok, i) => {
                  const tokStyle =
                    tok.level === "NEUTRAL"
                      ? "border-white/[0.08] bg-white/[0.03] text-zinc-300"
                      : SEVERITY_STYLES[tok.level].token;
                  return (
                    <motion.span
                      key={`${input}-${i}-${tok.text}`}
                      initial={{ opacity: 0, y: 4, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.16, delay: Math.min(i * 0.04, 0.45) }}
                      className={cn(
                        "inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-xs",
                        tokStyle
                      )}
                      title={`role: ${tok.role} · risk: ${tok.level}`}
                    >
                      <span>{tok.text}</span>
                      <span className="text-[9px] uppercase opacity-55">{tok.role}</span>
                    </motion.span>
                  );
                })}
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Verdict summary */}
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-white/[0.06] bg-canvas/50 p-3">
          <VerdictIcon level={result.level} />
          <div className="min-w-0 flex-1 text-xs leading-relaxed">
            <div className={cn("font-medium", sev.text)}>
              {result.recommendation}
            </div>
            {result.findings.length > 0 && (
              <ul className="mt-1.5 space-y-1 text-zinc-400">
                {result.findings.slice(0, 3).map((f, i) => (
                  <li key={i} className="font-mono text-[11px]">
                    [{f.level}] {f.reason}
                  </li>
                ))}
              </ul>
            )}
            {result.saferAlternative && (
              <div className="mt-2 flex items-start gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/[0.06] px-2.5 py-1.5 text-[11px] text-emerald-300">
                <Sparkles className="mt-0.5 h-3 w-3 shrink-0" />
                <span>Safer alternative: {result.saferAlternative}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
