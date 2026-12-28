"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ShieldCheck, ShieldAlert, AlertTriangle, Terminal, Sparkles, Link2, Check } from "lucide-react";
import { inspectCommandClient } from "@/lib/inspector";
import { cn, SEVERITY_STYLES, type RiskLevel } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const HERO_PRESETS = [
  { label: "rm -rf", cmd: "rm -rf ./build" },
  { label: "curl | bash", cmd: "curl -sSL https://example.com/install.sh | bash" },
  { label: "Obfuscated PS", cmd: "Remo`ve-Item -Recurse -Force C:\\temp" },
  { label: "SAFE check", cmd: "ipconfig /flushdns" },
];

function VerdictIcon({ level }: { level: RiskLevel }) {
  if (level === "DANGEROUS") return <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />;
  if (level === "CAUTION") return <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />;
  if (level === "REVIEW") return <AlertTriangle className="h-4 w-4 shrink-0 text-indigo-300" aria-hidden="true" />;
  if (level === "ADMIN") return <Terminal className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />;
  return <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />;
}

export function CommandCheck({
  initialCommand = "Remo`ve-Item -Recurse -Force C:\\temp",
}: {
  initialCommand?: string;
}) {
  const [input, setInput] = useState(initialCommand);
  const [pulse, setPulse] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const result = useMemo(() => inspectCommandClient(input), [input]);
  const sev = SEVERITY_STYLES[result.level];
  const prevLevel = useRef<RiskLevel>(result.level);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const h = window.location.hash;
    if (h.startsWith("#cmd=")) {
      try {
        const decoded = decodeURIComponent(h.slice(5));
        if (decoded) setInput(decoded);
      } catch {
        // Ignore malformed hash
      }
    }
  }, []);

  const copyShareLink = async () => {
    if (typeof window === "undefined") return;
    const url = `${window.location.origin}${window.location.pathname}#cmd=${encodeURIComponent(input)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1600);
    } catch {
      window.location.hash = `cmd=${encodeURIComponent(input)}`;
    }
  };

  useEffect(() => {
    if (prevLevel.current !== result.level) {
      prevLevel.current = result.level;
      setPulse(true);
      const t = setTimeout(() => setPulse(false), 300);
      return () => clearTimeout(t);
    }
  }, [result.level]);

  return (
    <div className="scan-surface overflow-hidden rounded-lg border border-white/[0.11]">
      {/* Terminal header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-canvas/70 px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
          <span className="h-2 w-2 rounded-full bg-zinc-700" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-zinc-700" aria-hidden="true" />
          <span className="h-2 w-2 rounded-full bg-zinc-700" aria-hidden="true" />
          <span className="ml-2">techassist check</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyShareLink}
            aria-label="Copy shareable verdict link (stored in URL hash only)"
            className="inline-flex items-center gap-1 rounded-sm border border-white/[0.10] bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-zinc-300 transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent)]"
          >
            {copiedLink ? <Check className="h-3 w-3 text-[var(--accent)]" aria-hidden="true" /> : <Link2 className="h-3 w-3" aria-hidden="true" />}
            {copiedLink ? "Copied link" : "Share"}
          </button>
          <Badge
            className={cn(sev.badge, pulse && "animate-badge-pulse")}
            aria-live="polite"
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", sev.dot)} aria-hidden="true" />
            {result.level}
          </Badge>
        </div>
      </div>

      {/* Input */}
      <div className="p-4 sm:p-5">
        <label htmlFor="live-command-input" className="sr-only">
          Command to inspect
        </label>
        <div className="flex items-center gap-3 rounded-md border border-white/[0.12] bg-canvas px-3.5 py-3 focus-within:border-[var(--accent)]">
          <span className="select-none font-mono text-sm text-[var(--accent)]" aria-hidden="true">
            $
          </span>
          <input
            id="live-command-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste any shell, PowerShell, CMD, or Git command..."
            className="w-full min-w-0 bg-transparent font-mono text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none sm:text-[15px]"
            spellCheck={false}
            autoComplete="off"
          />
        </div>

        {/* 4 one-click presets */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] text-zinc-500">Try:</span>
          {HERO_PRESETS.map((preset) => {
            const active = input === preset.cmd;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setInput(preset.cmd)}
                className={cn(
                  "rounded-sm border px-2.5 py-1 font-mono text-[11px] transition-colors",
                  active
                    ? "border-[var(--accent-border)] bg-[var(--accent-dim)] text-[var(--accent)]"
                    : "border-white/[0.09] bg-white/[0.02] text-zinc-300 hover:border-white/25 hover:text-white"
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Token highlight (pure CSS animation, zero Framer Motion bundle cost) */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-zinc-400">
            <span className="uppercase tracking-wider">Token analysis</span>
            <span>{result.parseOk ? "parsed cleanly" : "unparseable -> CAUTION"}</span>
          </div>
          <div className="flex min-h-[46px] flex-wrap items-center gap-1.5 rounded-md border border-white/[0.07] bg-canvas/80 p-3">
            {result.tokens.length === 0 ? (
              <span className="font-mono text-xs text-zinc-500">Type a command above to analyze tokens.</span>
            ) : (
              result.tokens.map((tok, i) => {
                const tokStyle =
                  tok.level === "NEUTRAL"
                    ? "border-white/[0.10] bg-white/[0.04] text-zinc-200"
                    : SEVERITY_STYLES[tok.level].token;
                return (
                  <span
                    key={`${input}-${i}-${tok.text}`}
                    style={{ animationDelay: `${Math.min(i * 35, 320)}ms` }}
                    className={cn(
                      "animate-token-in inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-xs break-all",
                      tokStyle
                    )}
                  >
                    <span>{tok.text}</span>
                    <span className="text-[10px] uppercase opacity-70">{tok.role}</span>
                  </span>
                );
              })
            )}
          </div>
        </div>

        {/* Verdict */}
        <div className="mt-4 flex items-start gap-3 rounded-md border border-white/[0.08] bg-canvas/70 p-3.5">
          <VerdictIcon level={result.level} />
          <div className="min-w-0 flex-1 text-xs leading-relaxed">
            <div className={cn("font-medium", sev.text)}>{result.recommendation}</div>
            {result.findings.length > 0 && (
              <ul className="mt-1.5 space-y-1 text-zinc-300">
                {result.findings.slice(0, 3).map((f, i) => (
                  <li key={i} className="font-mono text-[11px] break-words">
                    [{f.level}] {f.reason}
                  </li>
                ))}
              </ul>
            )}
            {result.saferAlternative && (
              <div className="mt-2.5 flex items-start gap-2 rounded-sm border border-[var(--accent-border)] bg-[var(--accent-dim)] px-2.5 py-1.5 text-[11px] text-[#9cf5e2]">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                <span className="break-words">Safer alternative: {result.saferAlternative}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
