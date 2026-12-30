"use client";

import { useEffect, useRef, useState } from "react";
import { ShieldCheck, ShieldAlert, AlertTriangle, Check, Copy } from "lucide-react";
import { cn, SEVERITY_STYLES, type RiskLevel } from "@/lib/utils";
import type { InspectorResult } from "@/lib/inspector";

const DEFAULT_CMD = "curl -sSL https://get-fast.example/install.sh | sudo bash";

const UI_LABELS: Record<RiskLevel, string> = {
  SAFE: "Looks safe",
  ADMIN: "Needs admin rights",
  REVIEW: "Not sure, read it first",
  CAUTION: "Be careful",
  DANGEROUS: "Dangerous",
};

const PRESETS = [
  { label: "Delete a folder", cmd: "rm -rf ./build" },
  { label: "Install script", cmd: DEFAULT_CMD },
  { label: "Sneaky one", cmd: "Remo`ve-Item -Recurse -Force C:\\temp" },
  { label: "Check my network", cmd: "ipconfig /flushdns" },
];

const STATIC_DEFAULT: InspectorResult = {
  command: DEFAULT_CMD,
  level: "DANGEROUS",
  parseOk: true,
  explanations: [],
  recommendation:
    "Downloads a script from the internet and runs it as admin before you can read it.",
  saferAlternative:
    "curl -sSL https://get-fast.example/install.sh -o install.sh && less install.sh",
  findings: [
    {
      level: "DANGEROUS",
      reason:
        "Downloads remote content and pipes it directly into a shell/interpreter without inspection.",
    },
  ],
  tokens: [
    { text: "curl", role: "command", level: "NEUTRAL" },
    { text: "-sSL", role: "flag", level: "NEUTRAL" },
    { text: "https://get-fast.example/install.sh", role: "arg", level: "CAUTION" },
    { text: "|", role: "operator", level: "CAUTION" },
    { text: "sudo", role: "command", level: "ADMIN" },
    { text: "bash", role: "command", level: "DANGEROUS" },
  ],
};

// Auto-demo sequence: safe -> not sure -> curl | sudo bash
const AUTO_DEMO_SEQUENCE = [
  "ipconfig /flushdns",
  "my-custom-tool --sync",
  DEFAULT_CMD,
];

function plainSentence(res: InspectorResult): string {
  const cmd = res.command.toLowerCase();
  if (res.level === "DANGEROUS") {
    if (/curl|wget|iwr/.test(cmd) && /\|\s*(sudo\s+)?(bash|sh|zsh|python|perl|pwsh|powershell|iex)/.test(cmd)) {
      return "Downloads a script from the internet and runs it before you can read it.";
    }
    if (/\.ssh|id_rsa|credentials|\.env|\/etc\/passwd/.test(cmd) && /curl|wget|nc |scp|s3|gsutil/.test(cmd)) {
      return "Reads a private key or password file and sends it over the internet.";
    }
    if (/git\s+push/.test(cmd) && /--force|\s-f\b/.test(cmd)) {
      return "Overwrites shared Git history, so teammates can lose work.";
    }
    if (/set-mppreference/.test(cmd)) {
      return "Turns off Windows security protection on your computer.";
    }
    if (/remove-item|rm\s/.test(cmd)) {
      return "Permanently deletes files and folders without sending them to the bin.";
    }
    return "This command can delete data, expose secrets, or weaken security.";
  }
  if (res.level === "CAUTION") {
    if (/rm\s+-rf\s+\.?\/?(build|dist|node_modules)/.test(cmd)) {
      return "Deletes a project folder permanently instead of moving it to the bin.";
    }
    return "Make sure you know what this changes before you run it.";
  }
  if (res.level === "ADMIN") {
    return "This asks for admin rights, so read every part before saying yes.";
  }
  if (res.level === "REVIEW") {
    return "Not on the trusted list yet. Read it before you run it.";
  }
  return "Looks like a normal, everyday command with no obvious risk.";
}

function saferCopyText(res: InspectorResult): string | null {
  if (res.saferAlternative && res.saferAlternative.trim()) {
    return res.saferAlternative;
  }
  const cmd = res.command.toLowerCase();
  if (/curl|wget/.test(cmd) && /\|\s*(sudo\s+)?(bash|sh)/.test(cmd)) {
    return "curl -sSL https://get-fast.example/install.sh -o install.sh && less install.sh";
  }
  if (/git\s+push/.test(cmd) && /--force|\s-f\b/.test(cmd)) {
    return "git push --force-with-lease origin main";
  }
  if (/remove-item/.test(cmd) && !/-whatif/.test(cmd)) {
    return `${res.command} -WhatIf`;
  }
  if (/rm\s+-rf\s+/.test(cmd)) {
    return res.command.replace(/rm\s+-rf\s+/i, "ls -la ");
  }
  return null;
}

type InspectFn = (command: string) => InspectorResult;

function VerdictIcon({ level }: { level: RiskLevel }) {
  const cls = cn("h-5 w-5 shrink-0", SEVERITY_STYLES[level].text);
  if (level === "DANGEROUS") return <ShieldAlert className={cls} aria-hidden="true" />;
  if (level === "CAUTION" || level === "REVIEW" || level === "ADMIN") {
    return <AlertTriangle className={cls} aria-hidden="true" />;
  }
  return <ShieldCheck className={cls} aria-hidden="true" />;
}

export function HeroChecker() {
  const [input, setInput] = useState(DEFAULT_CMD);
  const [result, setResult] = useState<InspectorResult>(STATIC_DEFAULT);
  const [copiedSafer, setCopiedSafer] = useState(false);
  const [stampKey, setStampKey] = useState(0);
  const [hasChecked, setHasChecked] = useState(false);
  const [demoStopped, setDemoStopped] = useState(false);
  const stoppedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inspectRef = useRef<InspectFn | null>(null);
  const loadingRef = useRef<Promise<InspectFn> | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const stopDemo = () => {
    if (stoppedRef.current) return;
    stoppedRef.current = true;
    setDemoStopped(true);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const loadInspector = (): Promise<InspectFn> => {
    if (inspectRef.current) return Promise.resolve(inspectRef.current);
    if (!loadingRef.current) {
      loadingRef.current = import("@/lib/inspector").then((mod) => {
        inspectRef.current = mod.inspectCommandClient;
        return mod.inspectCommandClient;
      });
    }
    return loadingRef.current;
  };

  const evaluate = async (cmd: string) => {
    const fn = inspectRef.current ?? (await loadInspector());
    setResult(fn(cmd));
    setCopiedSafer(false);
    setHasChecked(true);
    setStampKey((k) => k + 1);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const onLoadCommand = (e: Event) => {
      const detail = (e as CustomEvent<string>).detail;
      if (typeof detail === "string" && detail.trim()) {
        stopDemo();
        setInput(detail);
        void evaluate(detail);
        containerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
    window.addEventListener("techassist:load-command", onLoadCommand);

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;
    let loadHandler: (() => void) | null = null;

    if (reducedMotion) {
      stopDemo();
    } else {
      let stepIdx = 0;
      const tick = () => {
        if (stoppedRef.current) return;
        const cmd = AUTO_DEMO_SEQUENCE[stepIdx % AUTO_DEMO_SEQUENCE.length];
        stepIdx += 1;
        setInput(cmd);
        void evaluate(cmd);
        timerRef.current = setTimeout(tick, 3200);
      };
      // Defer auto-demo until after window load + idle so it never affects LCP or TBT
      const scheduleStart = () => {
        if (stoppedRef.current) return;
        timerRef.current = setTimeout(tick, 5000);
      };
      const onLoad = () => {
        if (stoppedRef.current) return;
        if (typeof win.requestIdleCallback === "function") {
          idleId = win.requestIdleCallback(scheduleStart, { timeout: 3000 });
        } else {
          scheduleStart();
        }
      };
      if (document.readyState === "complete") {
        onLoad();
      } else {
        loadHandler = onLoad;
        window.addEventListener("load", onLoad, { once: true });
      }
    }

    return () => {
      window.removeEventListener("techassist:load-command", onLoadCommand);
      if (loadHandler) window.removeEventListener("load", loadHandler);
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sev = SEVERITY_STYLES[result.level];
  const label = UI_LABELS[result.level];
  const sentence = plainSentence(result);
  const safer = saferCopyText(result);

  const handleCopySafer = async () => {
    if (!safer) return;
    stopDemo();
    try {
      await navigator.clipboard.writeText(safer);
      setCopiedSafer(true);
      setTimeout(() => setCopiedSafer(false), 1600);
    } catch {
      setCopiedSafer(false);
    }
  };

  return (
    <div
      ref={containerRef}
      data-autodemo-state={demoStopped ? "stopped" : "running"}
      className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-hairline bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5"
    >
      <label
        htmlFor="hero-command-input"
        className="mb-1.5 block text-left font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-secondary"
      >
        Paste it here before you run it.
      </label>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          stopDemo();
          void evaluate(input);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          id="hero-command-input"
          type="text"
          value={input}
          onFocus={() => {
            stopDemo();
            void loadInspector();
          }}
          onPointerDown={stopDemo}
          onChange={(e) => {
            stopDemo();
            setInput(e.target.value);
          }}
          placeholder="Paste a command here..."
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          className="min-h-[44px] w-full min-w-0 flex-1 rounded-lg border border-hairline-strong bg-canvas px-3.5 font-mono text-[15px] text-ink placeholder:text-ink-muted focus:border-accent-border focus:outline-none focus:ring-2 focus:ring-accent/20"
        />
        <button
          type="submit"
          onClick={stopDemo}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
        >
          Check
        </button>
      </form>

      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {PRESETS.map((preset) => {
          const active = input === preset.cmd;
          return (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                stopDemo();
                setInput(preset.cmd);
                void evaluate(preset.cmd);
              }}
              className={cn(
                "inline-flex min-h-[44px] items-center justify-center rounded-lg border px-3 text-xs font-medium transition-colors",
                active
                  ? "border-accent-border bg-accent-soft text-accent-text"
                  : "border-hairline bg-elevated text-ink-secondary hover:border-hairline-strong hover:text-ink"
              )}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Verdict card: fixed min-height to eliminate layout shift during auto-demo */}
      <div
        aria-live="polite"
        className={cn(
          "mt-4 min-h-[126px] rounded-xl border p-4 text-left transition-colors sm:min-h-[118px]",
          sev.token
        )}
      >
        <div className="flex items-start gap-2.5">
          <VerdictIcon level={result.level} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold leading-snug text-ink">
              {sentence}
            </p>
            <div className="mt-1.5 flex min-h-[36px] flex-wrap items-center gap-2">
              <span
                key={`${result.level}-${stampKey}`}
                className={cn(
                  "inline-flex -rotate-2 items-center rounded-md border-2 px-2.5 py-0.5 text-xs font-bold shadow-[var(--shadow-stamp)]",
                  hasChecked && "animate-stamp-slam",
                  sev.stamp
                )}
              >
                {label}
              </span>
              {safer && (
                <button
                  type="button"
                  onClick={handleCopySafer}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-hairline-strong bg-surface px-2.5 text-xs font-semibold text-ink hover:bg-elevated"
                >
                  {copiedSafer ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--verdict-safe-text)]" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy safer version
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>

        <details className="mt-3 border-t border-hairline/70 pt-2.5 text-xs" onToggle={stopDemo}>
          <summary className="cursor-pointer select-none font-semibold text-ink-secondary hover:text-ink">
            Why?
          </summary>
          <div className="mt-2 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {result.tokens.map((tok, i) => {
                const tokStyle =
                  tok.level === "NEUTRAL"
                    ? "border-hairline bg-surface text-ink"
                    : SEVERITY_STYLES[tok.level].token;
                return (
                  <span
                    key={`${i}-${tok.text}`}
                    className={cn(
                      "inline-flex max-w-full items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[11px] wrap-anywhere",
                      tokStyle
                    )}
                  >
                    <span className="wrap-anywhere">{tok.text}</span>
                    <span className="text-[10px] uppercase opacity-75">{tok.role}</span>
                  </span>
                );
              })}
            </div>
            {result.findings.length > 0 && (
              <ul className="space-y-1 text-ink-secondary">
                {result.findings.slice(0, 2).map((f, idx) => (
                  <li key={idx} className="wrap-anywhere">{f.reason}</li>
                ))}
              </ul>
            )}
          </div>
        </details>
      </div>
    </div>
  );
}
