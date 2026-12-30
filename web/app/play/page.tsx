import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { VerdictStreak } from "@/components/verdict-streak";
import { InteractiveHub } from "@/components/interactive-hub";
import { AttackSplitDemo } from "@/components/attack-split-demo";
import { TerminalReplay } from "@/components/terminal-replay";
import { AppleShowcase } from "@/components/apple-showcase";
import { AgentGuardSection } from "@/components/agent-guard-section";
import { DangerQuiz } from "@/components/danger-quiz";
import { CommandPalette } from "@/components/command-palette";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Interactive Lab & Mini Games",
  description:
    "Try the verdict streak challenge, danger quiz, attack split demo, terminal replay, and quick command palette.",
};

export default function PlayPage() {
  return (
    <div className="min-w-0">
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="mb-3 inline-flex min-h-[36px] items-center gap-1.5 font-mono text-xs font-medium text-ink-secondary hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to checker
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
                Interactive Lab
              </h1>
              <Badge className="border-hairline-strong bg-accent text-accent-ink">
                Games &amp; demos
              </Badge>
            </div>
            <p className="mt-2 max-w-2xl text-sm text-ink-secondary sm:text-base">
              All the hands-on quizzes, replays, and visual demos moved here so the homepage stays fast and focused.
            </p>
          </div>
          <CommandPalette />
        </div>
      </div>

      <VerdictStreak />

      <InteractiveHub
        attackSplit={<AttackSplitDemo />}
        terminalReplay={<TerminalReplay />}
        appleShowcase={<AppleShowcase />}
        agentGuard={<AgentGuardSection />}
        dangerQuiz={<DangerQuiz />}
      />
    </div>
  );
}
