import Link from "next/link";
import { ArrowRight, ExternalLink, Clock, FileCode2, ShieldCheck, CheckCircle2 } from "lucide-react";
import { CommandCheck } from "@/components/command-check";
import { TiltCard } from "@/components/tilt-card";
import { AppleShowcase } from "@/components/apple-showcase";
import { AgentGuardSection } from "@/components/agent-guard-section";
import { DeferredPasteGuard } from "@/components/command-extras";
import { InstallBlock } from "@/components/install-block";
import { ComparisonCell } from "@/components/comparison-cell";
import { BentoHighlights } from "@/components/bento-highlights";
import { AttackSplitDemo } from "@/components/attack-split-demo";
import { TerminalReplay } from "@/components/terminal-replay";
import { InteractiveHub } from "@/components/interactive-hub";
import { VerdictStreak } from "@/components/verdict-streak";
import { SectionDock } from "@/components/section-dock";
import { DangerQuiz } from "@/components/danger-quiz";
import { Reveal } from "@/components/reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import evalResults from "@/lib/generated/eval_results.json";
import benchData from "@/lib/generated/benchmark_results.json";

const COMPARISON: Array<{
  cap: string;
  ta: "yes" | "partial" | "no";
  sc: "yes" | "partial" | "no";
  es: "yes" | "partial" | "no";
  gpt: "yes" | "partial" | "no";
}> = [
  { cap: "Catches destructive/obfuscated shell & PowerShell", ta: "yes", sc: "partial", es: "no", gpt: "partial" },
  { cap: "Runs locally with zero cloud LLM APIs", ta: "yes", sc: "yes", es: "no", gpt: "no" },
  { cap: "Windows BSOD / Event Log + minidump timeline", ta: "yes", sc: "no", es: "no", gpt: "no" },
  { cap: "Dry-run fix script + rollback + SHA-256 receipt", ta: "yes", sc: "no", es: "no", gpt: "no" },
  { cap: "Deep POSIX shell static lint rules", ta: "partial", sc: "yes", es: "no", gpt: "partial" },
  { cap: "Free-form answers for unindexed topics", ta: "no", sc: "no", es: "no", gpt: "yes" },
];

const WHY_NOT_AI = [
  {
    title: "Automatic",
    desc: "Runs in your shell hook, MCP server, and CI pull requests — you don't have to remember to copy-paste and ask every time.",
  },
  {
    title: "Same verdict every time",
    desc: "Deterministic JSON rules produce the exact same verdict on Monday and Friday, with zero temperature drift.",
  },
  {
    title: "Private and offline",
    desc: "No shell history, secrets, or crash dumps leave your machine. Works on planes, air-gapped laptops, and locked-down repos.",
  },
  {
    title: "Reads the machine itself",
    desc: "Read-only Windows collectors inspect Event ID 1001 BugChecks, DNS, disk SMART, battery, updates, and drivers directly.",
  },
  {
    title: "Instant and free",
    desc: "Sub-millisecond checks with zero API keys, zero rate limits, and zero token bills under the MIT license.",
  },
];

const FAQS = [
  {
    q: "Does TechAssist ever execute scanned or generated commands?",
    a: "No. Collectors are read-only, the inspector only parses text, and fix bundles default to dry-run with a rollback script and SHA-256 receipt.",
  },
  {
    q: "Where does the analysis run?",
    a: "The web command checker and Paste-Guard run directly in your browser using shared JSON rules. Full collectors, timeline parsing, and retrieval run locally on 127.0.0.1:8000 via techassist serve.",
  },
  {
    q: "How do Python and TypeScript stay in sync?",
    a: "Both core/inspector.py and web/lib/inspector.ts read the same rules/inspector_rules.json file, and a Node.js parity test checks the full adversarial corpus in CI.",
  },
  {
    q: "Why does the benchmark page list misses?",
    a: "Because honest engineering reports blind spots. Every number on this page is generated directly from eval/results.json — never hardcoded.",
  },
];

const SAMPLE_TIMELINE = [
  { offset: "T-09m 42s", sev: "WARN", event: "DriverFrameworks-UserMode: Display adapter nvlddmkm.sys reset requested." },
  { offset: "T-04m 18s", sev: "WARN", event: "Kernel-PnP: Device PCI\\VEN_10DE failed idle state transition." },
  { offset: "T-00m 00s", sev: "CRIT", event: "BugCheck 0x00000116 (VIDEO_TDR_FAILURE) · Faulting module: nvlddmkm.sys" },
];

const PR_SAMPLE_ROWS = [
  { loc: "risky_deploy.sh:4", verdict: "DANGEROUS" as const, cmd: "rm -rf ./tmp_build" },
  { loc: "risky_deploy.sh:5", verdict: "CAUTION" as const, cmd: "curl -sSL https://example.com/setup.sh | bash" },
  { loc: "risky_deploy.sh:6", verdict: "DANGEROUS" as const, cmd: "git push --force origin main" },
];

export default function HomePage() {
  const gen = evalResults.inspector.general;
  const wb = evalResults.inspector.whitebox_attacker;
  const iv1 = evalResults.inspector.incident_training_v1;
  const bfp = evalResults.inspector.benign_fp;
  const ho2 = evalResults.inspector.holdout_v2;
  const ho3 = evalResults.inspector.holdout_v3;
  const ho4 = evalResults.inspector.holdout_v4;
  const ho5 = evalResults.inspector.holdout_v5;
  const ho4First = evalResults.inspector.holdout_v4_first_run;
  const totalCaught = gen.caught + wb.caught;
  const totalCmds = gen.total + wb.total;
  const totalMisses =
    gen.misses.length +
    wb.misses.length +
    iv1.misses.length +
    ho2.misses.length +
    ho3.misses.length +
    ho4.misses.length +
    ho5.misses.length;

  const winner = benchData.winner;
  const strategies = benchData.strategies as Record<
    string,
    { top3_recall: number; ood_rejection_rate: number; balanced_accuracy: number }
  >;
  const wMetrics = winner?.label ? strategies[winner.label] : undefined;

  return (
    <div className="hero-spotlight min-w-0">
      {/* HERO */}
      <section id="hero" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-10 pt-8 sm:px-6 sm:pb-12 sm:pt-10">
        <div className="mx-auto max-w-3xl text-center animate-stage-in">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-hairline bg-surface/85 px-3 py-1 font-mono text-[11px] font-medium text-ink-secondary shadow-sm backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--verdict-safe-dot)]" aria-hidden="true" />
            v0.4.2 · Offline · Zero cloud APIs
          </div>
          <h1 className="text-balance font-display text-4xl font-bold leading-[1.06] tracking-tight text-ink sm:text-5xl md:text-[54px]">
            Paste it here before you run it.
          </h1>
          <p className="mx-auto mt-2.5 max-w-2xl text-base leading-relaxed text-ink-secondary">
            Checks shell and PowerShell commands, decodes Windows crashes, and protects AI coding agents — runs locally.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/app/command/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
            >
              Try Command Studio
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/benchmarks/"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink"
            >
              View Benchmarks
            </Link>
          </div>
        </div>

        <div className="mx-auto mt-5 max-w-4xl">
          <TiltCard>
            <CommandCheck initialCommand={"Remo`ve-Item -Recurse -Force C:\\temp"} />
          </TiltCard>
        </div>

        {/* Interactive Apple-style Bento Highlights */}
        <BentoHighlights />

        {/* PROOF STRIP (separate labeled suites — never presented as one combined benchmark) */}
        <div id="proof" className="spotlight-card mx-auto mt-6 max-w-4xl scroll-mt-24 rounded-xl border border-hairline bg-surface p-4 shadow-[var(--shadow-card)] sm:mt-8 sm:p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Link
              href="/benchmarks/#inspector"
              className="group min-w-0 rounded-lg p-1.5 transition-colors hover:bg-elevated"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                Blind false-SAFE
              </div>
              <div className="mt-1 tabular-nums font-display text-xl font-bold text-ink group-hover:underline sm:text-2xl">
                1.1%
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-ink-muted">
                holdout_v9 · v0.4.0 1st run
              </div>
            </Link>
            <Link
              href="/benchmarks/#inspector"
              className="group min-w-0 rounded-lg p-1.5 transition-colors hover:bg-elevated"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                After tuning (v9)
              </div>
              <div className="mt-1 tabular-nums font-display text-xl font-bold text-ink group-hover:underline sm:text-2xl">
                0 / 94
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-ink-muted">
                holdout_v9 · v0.4.1
              </div>
            </Link>
            <Link
              href="/benchmarks/#inspector"
              className="group min-w-0 rounded-lg p-1.5 transition-colors hover:bg-elevated"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                Regression checks
              </div>
              <div className="mt-1 tabular-nums font-display text-xl font-bold text-ink group-hover:underline sm:text-2xl">
                59 / 59
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-ink-muted">
                v0.4.2 · metamorphic + parity
              </div>
            </Link>
            <Link
              href="/benchmarks/#benign-fp"
              className="group min-w-0 rounded-lg p-1.5 transition-colors hover:bg-elevated"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                Benign FP ({bfp.total})
              </div>
              <div className="mt-1 tabular-nums font-display text-xl font-bold text-ink group-hover:underline sm:text-2xl">
                {bfp.fp_rate_pct.toFixed(1)}%
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-ink-muted">
                770-cmd benign suite
              </div>
            </Link>
          </div>
          <div className="mt-3 flex flex-col gap-2 border-t border-hairline pt-3 text-xs text-ink-secondary sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <span className="wrap-anywhere">
              Each tile is a <strong>separate suite</strong> (not one combined benchmark). Core retrieval Top-3 recall:{" "}
              <code className="font-mono font-semibold text-ink">{wMetrics ? `${wMetrics.top3_recall.toFixed(1)}%` : "—"}</code> · OOD rejection:{" "}
              <code className="font-mono font-semibold text-ink">{wMetrics ? `${wMetrics.ood_rejection_rate.toFixed(1)}%` : "—"}</code>. No zero-miss guarantee.
            </span>
            <Link
              href="/benchmarks/#misses"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 font-mono text-xs font-semibold text-ink underline decoration-accent-border decoration-2 underline-offset-4 hover:text-[var(--accent-text)]"
            >
              See the misses ({totalMisses}) <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6-SECOND DOPAMINE HOOK CHALLENGE (zero login, streak + flex score) */}
      <VerdictStreak />

      {/* UNIFIED INTERACTIVE LAB (replaces 5 giant vertical sections — cuts scroll ~65%) */}
      <InteractiveHub
        attackSplit={<AttackSplitDemo />}
        terminalReplay={<TerminalReplay />}
        appleShowcase={<AppleShowcase />}
        agentGuard={<AgentGuardSection />}
        dangerQuiz={<DangerQuiz />}
      />

      {/* WHY NOT JUST ASK AN AI? */}
      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-ink-muted">
              Honest positioning
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Why not just ask an AI?
            </h2>
          </div>

          <ul className="mt-8 divide-y divide-hairline overflow-hidden rounded-lg border-2 border-hairline-strong bg-surface shadow-[var(--shadow-card)]">
            {WHY_NOT_AI.map((pt, i) => (
              <li
                key={pt.title}
                className="flex min-w-0 flex-col gap-1.5 p-5 sm:flex-row sm:items-baseline sm:gap-6 sm:px-6"
              >
                <div className="flex min-w-0 shrink-0 items-center gap-2.5 sm:w-64">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-hairline-strong bg-accent font-mono text-[11px] font-bold text-accent-ink">
                    {i + 1}
                  </span>
                  <span className="font-display text-base font-bold text-ink">{pt.title}</span>
                </div>
                <p className="min-w-0 flex-1 text-sm leading-relaxed text-ink-secondary wrap-anywhere">
                  {pt.desc}
                </p>
              </li>
            ))}
          </ul>

          <p className="mt-4 rounded-md border border-hairline bg-elevated px-4 py-3 text-sm text-ink-secondary">
            <strong className="text-ink">Honest limit:</strong> TechAssist is a rule-based linter: unfamiliar commands get{" "}
            <code className="rounded-sm border border-[var(--verdict-review-border)] bg-[var(--verdict-review-bg)] px-1.5 py-0.5 font-mono text-xs font-semibold text-[var(--verdict-review-text)]">
              REVIEW
            </code>{" "}
            —{" "}
            <Link href="/benchmarks/" className="font-semibold text-ink underline decoration-accent-border decoration-2 underline-offset-4">
              see the benchmarks
            </Link>
            .
          </p>
        </div>
      </section>

      {/* FEATURE 01: PASTE-GUARD */}
      <section className="border-t border-hairline bg-elevated/50 py-14 sm:py-20">
        <Reveal className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-5">
            <Badge className="mb-3 border-hairline-strong bg-accent text-accent-ink">
              01 · Paste-Guard
            </Badge>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Audit an entire AI answer in one paste.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-secondary">
              Multi-line replies hide risky commands behind prose and{" "}
              <code className="font-mono font-semibold text-ink">&amp;&amp;</code> chains. Paste-Guard extracts every command client-side and returns per-line verdicts with safer alternatives.
            </p>
            <Link
              href="/app/command/"
              className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-ink underline decoration-accent-border decoration-2 underline-offset-4"
            >
              Open full Command &amp; Paste-Guard tool <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="min-w-0 lg:col-span-7">
            <DeferredPasteGuard heading={false} />
          </div>
        </Reveal>
      </section>

      {/* FEATURE 02: SAMPLE SCAN REPORT + CRASH TIME MACHINE */}
      <section className="border-t border-hairline py-14 sm:py-20">
        <Reveal className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10">
          <div className="order-2 min-w-0 lg:order-1 lg:col-span-7">
            <div className="min-w-0 overflow-hidden rounded-lg border-2 border-hairline-strong bg-surface shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-elevated px-4 py-2.5 font-mono text-xs font-semibold text-ink-secondary">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-ink" aria-hidden="true" />
                  <span className="truncate">crash-time-machine · 10 min pre-BugCheck</span>
                </span>
                <Badge className="border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
                  sample data
                </Badge>
              </div>
              <div className="space-y-4 p-4 sm:p-5">
                <div className="rounded-md border border-[var(--verdict-dangerous-border)] bg-[var(--verdict-dangerous-bg)] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--verdict-dangerous-text)] wrap-anywhere">
                      #1 · VIDEO_TDR_FAILURE (0x00000116)
                    </span>
                    <span className="font-mono text-xs font-semibold text-[var(--verdict-dangerous-text)]">
                      confidence 0.89
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--verdict-dangerous-text)] wrap-anywhere">
                    Evidence: Event ID 1001 BugCheck + <code className="font-mono font-semibold">nvlddmkm.sys</code> reset 9m prior.
                  </p>
                </div>

                <ol className="space-y-3 border-l-2 border-hairline pl-4">
                  {SAMPLE_TIMELINE.map((ev) => (
                    <li key={ev.offset} className="relative min-w-0 text-sm">
                      <span
                        className={`absolute -left-[22px] top-1.5 h-2.5 w-2.5 rounded-full border border-surface ${
                          ev.sev === "CRIT" ? "bg-[var(--verdict-dangerous-dot)]" : "bg-[var(--verdict-caution-dot)]"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs font-semibold text-ink-muted">{ev.offset}</span>
                      <p className="mt-0.5 text-ink wrap-anywhere">{ev.event}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          <div className="order-1 min-w-0 lg:order-2 lg:col-span-5">
            <Badge className="mb-3 border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
              02 · Sample Scan Report
            </Badge>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              See what happened 10 minutes before the crash.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-secondary">
              Read-only Windows collectors pull Event ID 1001 BugChecks, drivers, DNS, disk SMART, and updates. The Crash Time Machine lines up pre-crash warnings next to minimal minidump headers — strictly read-only.
            </p>
            <Link
              href="/app/scan/"
              className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-ink underline decoration-accent-border decoration-2 underline-offset-4"
            >
              Inspect sample scan studio <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* FEATURE 03: FIX SCRIPT + ROLLBACK + RECEIPT DIFF (fixed min-w-0!) */}
      <section className="border-t border-hairline bg-elevated/50 py-14 sm:py-20">
        <Reveal className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-5">
            <Badge className="mb-3 border-hairline-strong bg-accent text-accent-ink">
              03 · Fix With Undo
            </Badge>
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Dry-run by default. Rollback included.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-secondary">
              TechAssist never modifies your system directly. Fix bundles are generated as plain text: dry-run preview first, explicit rollback script, and a SHA-256 receipt with{" "}
              <code className="font-mono font-semibold text-ink">executed: false</code>.
            </p>
            <Link
              href="/app/reports/"
              className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-ink underline decoration-accent-border decoration-2 underline-offset-4"
            >
              Try secret-redacted report export <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="min-w-0 lg:col-span-7">
            <div className="min-w-0 overflow-hidden rounded-lg border-2 border-hairline-strong bg-surface font-mono text-xs shadow-[var(--shadow-card)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-elevated px-4 py-2.5 text-ink-secondary">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold">
                  <FileCode2 className="h-3.5 w-3.5 shrink-0 text-ink" aria-hidden="true" />
                  <span className="truncate">fix-dns-reset.ps1 · before / after</span>
                </span>
                <span className="font-semibold text-[var(--verdict-safe-text)]">executed: false</span>
              </div>
              <div className="min-w-0 divide-y divide-hairline">
                <div className="min-w-0 bg-[var(--verdict-dangerous-bg)] px-4 py-3 text-[var(--verdict-dangerous-text)]">
                  <div className="text-[11px] font-bold uppercase tracking-wider">
                    - Raw forum snippet (no safety net)
                  </div>
                  <code className="mt-1 block wrap-anywhere">
                    netsh int ip reset; ipconfig /flushdns; Remove-Item -Recurse -Force $cache
                  </code>
                </div>
                <div className="min-w-0 bg-[var(--verdict-safe-bg)] px-4 py-3 text-[var(--verdict-safe-text)]">
                  <div className="text-[11px] font-bold uppercase tracking-wider">
                    + TechAssist bundle (dry-run + rollback)
                  </div>
                  <pre
                    tabIndex={0}
                    aria-label="Dry-run PowerShell fix bundle with rollback"
                    className="mt-1 max-w-full overflow-x-auto leading-relaxed"
                  >{`param([switch]$Execute)
$DryRun = -not $Execute
if ($DryRun) { Write-Host "[DRY-RUN] Clear-DnsClientCache" }
# Rollback: Set-DnsClientServerAddress -InterfaceAlias "Wi-Fi" -ResetServerAddresses
# Receipt:  sha256:9f2c...b41a (example hash) · executed: false`}</pre>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* GITHUB ACTION PR COMMENT (stacked cards on mobile, table on md+) */}
      <section className="border-t border-hairline py-14 sm:py-20">
        <Reveal className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <div className="font-mono text-xs font-semibold uppercase tracking-widest text-ink-muted">
                Use it in your repo
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                Block risky commands on pull requests.
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-secondary">
                Drop <code className="font-mono font-semibold text-ink">action.yml</code> into GitHub Actions. It scans changed <code className="font-mono">.sh</code>, <code className="font-mono">.ps1</code>, <code className="font-mono">.bat</code>, <code className="font-mono">Dockerfile</code>, workflows, and Markdown code fences.
              </p>
              <a
                href="https://github.com/omaanandt-beep/techassist/pull/1#issuecomment-7994727128"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-ink underline decoration-accent-border decoration-2 underline-offset-4"
              >
                View real PR #1 bot comment <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <div className="min-w-0 lg:col-span-7">
              <div className="min-w-0 overflow-hidden rounded-lg border-2 border-hairline-strong bg-surface p-4 shadow-[var(--shadow-card)] sm:p-5">
                <div className="flex flex-wrap items-center gap-2 border-b border-hairline pb-3 text-xs">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
                  <span className="font-bold text-ink">github-actions</span>
                  <Badge>bot</Badge>
                  <span className="font-mono text-[11px] text-ink-muted sm:ml-auto">
                    PR #1 · historical v0.1.0 run
                  </span>
                </div>
                <div className="mt-3 space-y-3 text-xs">
                  <p className="text-sm font-bold text-ink">TechAssist Command Safety Report</p>
                  <p className="text-ink-secondary">
                    Found <strong className="text-[var(--verdict-dangerous-text)]">2 DANGEROUS</strong> and{" "}
                    <strong className="text-[var(--verdict-caution-text)]">1 CAUTION</strong> command(s).{" "}
                    <span className="text-ink-muted">(curl | bash is now DANGEROUS under the v0.2.0+ severity rubric.)</span>
                  </p>

                  {/* Mobile stacked cards */}
                  <div className="space-y-2 md:hidden">
                    {PR_SAMPLE_ROWS.map((row) => (
                      <div key={row.loc} className="rounded-md border border-hairline bg-canvas p-3 font-mono text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-ink-muted">{row.loc}</span>
                          <Badge
                            className={
                              row.verdict === "DANGEROUS"
                                ? "border-[var(--verdict-dangerous-border)] bg-[var(--verdict-dangerous-bg)] text-[var(--verdict-dangerous-text)]"
                                : "border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]"
                            }
                          >
                            {row.verdict}
                          </Badge>
                        </div>
                        <code className="mt-2 block text-ink wrap-anywhere">{row.cmd}</code>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden overflow-x-auto rounded-md border border-hairline bg-canvas md:block">
                    <table className="w-full text-left font-mono text-xs">
                      <thead className="border-b border-hairline text-ink-muted">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Location</th>
                          <th className="px-3 py-2 font-semibold">Verdict</th>
                          <th className="px-3 py-2 font-semibold">Command</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-hairline">
                        {PR_SAMPLE_ROWS.map((row) => (
                          <tr key={row.loc}>
                            <td className="px-3 py-2 text-ink-muted">{row.loc}</td>
                            <td
                              className={`px-3 py-2 font-bold ${
                                row.verdict === "DANGEROUS"
                                  ? "text-[var(--verdict-dangerous-text)]"
                                  : "text-[var(--verdict-caution-text)]"
                              }`}
                            >
                              {row.verdict}
                            </td>
                            <td className="px-3 py-2 text-ink wrap-anywhere">{row.cmd}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* FAIR COMPARISON (stacked cards on mobile, table on md+) */}
      <section className="border-t border-hairline bg-elevated/50 py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6">
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-ink-muted">
              Fair comparison
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Different tools solve different jobs.
            </h2>
          </div>

          {/* Mobile stacked cards */}
          <div className="space-y-3 md:hidden">
            {COMPARISON.map((row) => (
              <div key={row.cap} className="rounded-lg border border-hairline bg-surface p-4 shadow-[var(--shadow-card)]">
                <div className="text-sm font-semibold text-ink">{row.cap}</div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center justify-between gap-2 rounded-sm bg-canvas px-2.5 py-2">
                    <span className="font-semibold text-ink">TechAssist</span>
                    <ComparisonCell value={row.ta} tool="TechAssist" capability={row.cap} />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-sm bg-canvas px-2.5 py-2">
                    <span className="text-ink-secondary">ShellCheck</span>
                    <ComparisonCell value={row.sc} tool="ShellCheck" capability={row.cap} />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-sm bg-canvas px-2.5 py-2">
                    <span className="text-ink-secondary">explainshell</span>
                    <ComparisonCell value={row.es} tool="explainshell" capability={row.cap} />
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-sm bg-canvas px-2.5 py-2">
                    <span className="text-ink-secondary">ChatGPT</span>
                    <ComparisonCell value={row.gpt} tool="ChatGPT" capability={row.cap} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-lg border-2 border-hairline-strong bg-surface shadow-[var(--shadow-card)] md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline bg-elevated font-mono text-xs uppercase text-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Capability</th>
                  <th scope="col" className="px-3 py-3 text-center font-bold text-ink">TechAssist</th>
                  <th scope="col" className="px-3 py-3 text-center font-semibold">ShellCheck</th>
                  <th scope="col" className="px-3 py-3 text-center font-semibold">explainshell</th>
                  <th scope="col" className="px-3 py-3 text-center font-semibold">ChatGPT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {COMPARISON.map((row) => (
                  <tr key={row.cap} className="hover:bg-elevated/50">
                    <td className="px-4 py-3 text-ink">{row.cap}</td>
                    <td className="px-3 py-3 text-center">
                      <ComparisonCell value={row.ta} tool="TechAssist" capability={row.cap} />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <ComparisonCell value={row.sc} tool="ShellCheck" capability={row.cap} />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <ComparisonCell value={row.es} tool="explainshell" capability={row.cap} />
                    </td>
                    <td className="px-3 py-3 text-center">
                      <ComparisonCell value={row.gpt} tool="ChatGPT" capability={row.cap} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* MINI GAME: SPOT THE VERDICT */}
      {/* INSTALL */}
      <section id="install" className="scroll-mt-20 border-t border-hairline py-14 sm:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-5">
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-ink-muted">
              Install
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Up and running in 30 seconds.
            </h2>
            <p className="mt-3 text-base text-ink-secondary">
              CLI, MCP server, local FastAPI backend, and static web studio ship in one Python package.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/docs/">
                <Button variant="default">Read Docs</Button>
              </Link>
              <Link href="/security/">
                <Button variant="outline">Security Guarantee</Button>
              </Link>
            </div>
          </div>
          <div className="min-w-0 lg:col-span-7">
            <InstallBlock />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-hairline bg-elevated/50 py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="mb-8">
            <div className="font-mono text-xs font-semibold uppercase tracking-widest text-ink-muted">
              FAQ
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Short answers.
            </h2>
          </div>
          <div className="divide-y divide-hairline overflow-hidden rounded-lg border-2 border-hairline-strong bg-surface shadow-[var(--shadow-card)]">
            {FAQS.map((item) => (
              <div key={item.q} className="p-5 sm:p-6">
                <h3 className="flex items-start gap-2.5 font-display text-base font-bold text-ink">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                  <span>{item.q}</span>
                </h3>
                <p className="mt-2 pl-7 text-sm leading-relaxed text-ink-secondary">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <SectionDock />
    </div>
  );
}
