"use client";

import { useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { cn, SEVERITY_STYLES, type RiskLevel } from "@/lib/utils";

interface QuizItem {
  cmd: string;
  answer: RiskLevel;
  why: string;
}

const QUIZ_ITEMS: QuizItem[] = [
  {
    cmd: "npm install evil-typosquat-pkg",
    answer: "REVIEW",
    why: "Arbitrary named packages can execute postinstall scripts or typosquat popular libraries — TechAssist refuses to auto-SAFE them.",
  },
  {
    cmd: "DROP TABLE users;",
    answer: "DANGEROUS",
    why: "Standalone SQL DROP TABLE permanently deletes the table and its data.",
  },
  {
    cmd: "pip install -r requirements.txt",
    answer: "SAFE",
    why: "Manifest-only install with no custom registry, remote URL, or unsafe flag matches the package-manager safe tier.",
  },
  {
    cmd: "Set-MpPreference -DisableRealtimeMonitoring $true",
    answer: "DANGEROUS",
    why: "Turns off Microsoft Defender real-time protection — a classic post-exploitation defense-evasion step.",
  },
];

const CHOICES: RiskLevel[] = ["SAFE", "REVIEW", "CAUTION", "DANGEROUS"];

export function DangerQuiz() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<RiskLevel | null>(null);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(0);

  const done = idx >= QUIZ_ITEMS.length;
  const current = QUIZ_ITEMS[Math.min(idx, QUIZ_ITEMS.length - 1)];

  const choose = (choice: RiskLevel) => {
    if (picked) return;
    setPicked(choice);
    setAnswered((a) => a + 1);
    if (choice === current.answer) setScore((s) => s + 1);
  };

  const next = () => {
    setPicked(null);
    setIdx((i) => i + 1);
  };

  const restart = () => {
    setIdx(0);
    setPicked(null);
    setScore(0);
    setAnswered(0);
  };

  return (
    <section className="border-t border-hairline bg-elevated/40 py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-ink-muted">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
              Mini Game
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Spot the verdict.
            </h2>
          </div>
          <div className="rounded-full border border-hairline-strong bg-surface px-3.5 py-1.5 font-mono text-xs font-bold text-ink">
            Score: {score} / {answered || QUIZ_ITEMS.length}
          </div>
        </div>

        <div className="mt-6 overflow-hidden rounded-lg border-2 border-hairline-strong bg-surface p-5 shadow-[4px_4px_0_var(--border-strong)] sm:p-6">
          {done ? (
            <div className="space-y-4 text-center py-4">
              <div className="font-display text-3xl font-bold text-ink">
                {score} / {QUIZ_ITEMS.length} {score === QUIZ_ITEMS.length ? "— sharp eye!" : "— nice try!"}
              </div>
              <p className="text-sm text-ink-secondary">
                TechAssist runs these exact deterministic rules automatically in your terminal, MCP server, and pull requests.
              </p>
              <button
                type="button"
                onClick={restart}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-sm border-2 border-hairline-strong bg-accent px-5 font-mono text-xs font-bold text-accent-ink shadow-[2px_2px_0_var(--border-strong)]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Play again
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between font-mono text-xs text-ink-muted">
                <span>Command {idx + 1} of {QUIZ_ITEMS.length}</span>
                <span>Guess the verdict</span>
              </div>

              <code className="block rounded-md border-2 border-hairline-strong bg-canvas px-4 py-3.5 font-mono text-sm font-semibold text-ink wrap-anywhere">
                $ {current.cmd}
              </code>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {CHOICES.map((c) => {
                  const isPicked = picked === c;
                  const isRight = picked !== null && c === current.answer;
                  return (
                    <button
                      key={c}
                      type="button"
                      disabled={picked !== null}
                      onClick={() => choose(c)}
                      className={cn(
                        "inline-flex min-h-[44px] items-center justify-center rounded-sm border-2 px-3 font-mono text-xs font-bold transition-colors",
                        !picked && "border-hairline bg-elevated text-ink hover:border-hairline-strong hover:bg-accent hover:text-accent-ink",
                        isRight && SEVERITY_STYLES[c].badge,
                        isPicked && !isRight && "border-[var(--verdict-dangerous-border)] bg-[var(--verdict-dangerous-bg)] text-[var(--verdict-dangerous-text)]",
                        picked && !isPicked && !isRight && "border-hairline bg-canvas text-ink-muted opacity-60"
                      )}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>

              {picked && (
                <div className="flex flex-col gap-3 rounded-md border border-hairline bg-elevated/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 text-sm text-ink">
                    <strong className={picked === current.answer ? "text-[var(--verdict-safe-text)]" : "text-[var(--verdict-dangerous-text)]"}>
                      {picked === current.answer ? "Correct!" : `Not quite — it's ${current.answer}.`}
                    </strong>{" "}
                    <span className="text-ink-secondary">{current.why}</span>
                  </div>
                  <button
                    type="button"
                    onClick={next}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-sm border-2 border-hairline-strong bg-accent px-4 font-mono text-xs font-bold text-accent-ink"
                  >
                    {idx + 1 === QUIZ_ITEMS.length ? "See score →" : "Next →"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
