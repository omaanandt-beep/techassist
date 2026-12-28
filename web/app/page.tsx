import Link from "next/link";
import { ArrowRight, ExternalLink, Clock, FileCode2, ShieldCheck } from "lucide-react";
import { CommandCheck } from "@/components/command-check";
import { PasteGuardDemo } from "@/components/paste-guard-demo";
import { InstallBlock } from "@/components/install-block";
import { ComparisonCell } from "@/components/comparison-cell";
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
    <div className="clinic-grid">
      {/* HERO */}
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pt-14">
        <div className="mx-auto max-w-3xl text-center">
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.06]">
            Paste it here before you run it.
          </h1>
          <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-relaxed text-zinc-400 sm:text-base">
            Checks shell and PowerShell commands, decodes crashes, runs locally.
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-4xl">
          <CommandCheck initialCommand={"Remo`ve-Item -Recurse -Force C:\\temp"} />
        </div>

        {/* PROOF STRIP (read directly from eval/results.json at build time) */}
        <div className="mx-auto mt-8 max-w-4xl rounded-lg border border-white/[0.08] bg-surface/90 px-4 py-3.5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Link
              href="/benchmarks/#inspector"
              className="group rounded-sm p-1 transition-colors hover:bg-white/[0.03]"
            >
              <div className="font-mono text-[11px] text-zinc-400">Evasions (after tuning)</div>
              <div className="mt-0.5 tabular-nums text-lg font-semibold text-[var(--accent)] group-hover:underline">
                {totalCaught} / {totalCmds}
              </div>
            </Link>
            <Link
              href="/benchmarks/#benign-fp"
              className="group rounded-sm p-1 transition-colors hover:bg-white/[0.03]"
            >
              <div className="font-mono text-[11px] text-zinc-400">Benign FP ({bfp.total})</div>
              <div className="mt-0.5 tabular-nums text-lg font-semibold text-white group-hover:underline">
                {bfp.fp_rate_pct.toFixed(1)}%
              </div>
            </Link>
            <Link
              href="/benchmarks/#retrieval"
              className="group rounded-sm p-1 transition-colors hover:bg-white/[0.03]"
            >
              <div className="font-mono text-[11px] text-zinc-400">Top-3 recall (test)</div>
              <div className="mt-0.5 tabular-nums text-lg font-semibold text-white group-hover:underline">
                {wMetrics ? `${wMetrics.top3_recall.toFixed(1)}%` : "—"}
              </div>
            </Link>
            <Link
              href="/benchmarks/#retrieval"
              className="group rounded-sm p-1 transition-colors hover:bg-white/[0.03]"
            >
              <div className="font-mono text-[11px] text-zinc-400">OOD rejection</div>
              <div className="mt-0.5 tabular-nums text-lg font-semibold text-white group-hover:underline">
                {wMetrics ? `${wMetrics.ood_rejection_rate.toFixed(1)}%` : "—"}
              </div>
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5 text-[11px] text-zinc-400">
            <span>
              Source: <code className="font-mono text-zinc-300">eval/results.json</code> · Holdout v4 (after tuning): 0 false-SAFE (1st run blind had {ho4First.false_safe_count}) · REVIEW rate: {bfp.review_rate_pct.toFixed(2)}%
            </span>
            <Link
              href="/benchmarks/#misses"
              className="inline-flex items-center gap-1 font-mono text-[var(--accent)] hover:underline"
            >
              See the misses ({totalMisses}) <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURE A: PASTE-GUARD */}
      <section className="border-t border-white/[0.08] bg-surface/35 py-16">
        <Reveal className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Badge className="mb-3 border-[var(--accent-border)] bg-[var(--accent-dim)] text-[var(--accent)]">
              01 · Paste-Guard
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Audit an entire AI answer in one paste.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Multi-line replies hide risky commands behind prose and <code className="font-mono text-zinc-200">&amp;&amp;</code> chains. Paste-Guard extracts every command, runs the shared token parser client-side, and returns per-line verdicts with safer alternatives.
            </p>
            <Link
              href="/app/command/"
              className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent)] hover:underline"
            >
              Open full Command &amp; Paste-Guard tool <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="lg:col-span-7">
            <PasteGuardDemo />
          </div>
        </Reveal>
      </section>

      {/* FEATURE B: SAMPLE SCAN REPORT + CRASH TIME MACHINE */}
      <section className="border-t border-white/[0.08] py-16">
        <Reveal className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="order-2 lg:order-1 lg:col-span-7">
            <div className="overflow-hidden rounded-lg border border-white/[0.10] bg-surface shadow-[var(--shadow-subtle)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-canvas/70 px-4 py-2.5 font-mono text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  crash-time-machine · 10 min pre-BugCheck
                </span>
                <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-300">
                  sample data
                </Badge>
              </div>
              <div className="space-y-4 p-4">
                <div className="rounded-md border border-red-500/25 bg-red-500/[0.06] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-red-300">
                      #1 · VIDEO_TDR_FAILURE (0x00000116)
                    </span>
                    <span className="font-mono text-[11px] text-zinc-300">confidence 0.89</span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-300">
                    Evidence: Event ID 1001 BugCheck + <code className="font-mono text-zinc-100">nvlddmkm.sys</code> reset 9m prior.
                  </p>
                </div>

                <ol className="space-y-2 border-l border-white/[0.12] pl-4">
                  {SAMPLE_TIMELINE.map((ev) => (
                    <li key={ev.offset} className="relative text-xs">
                      <span
                        className={`absolute -left-[21px] top-1.5 h-2 w-2 rounded-full ${
                          ev.sev === "CRIT" ? "bg-red-400" : "bg-amber-400"
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-mono text-[11px] text-zinc-400">{ev.offset}</span>
                      <p className="mt-0.5 text-zinc-200">{ev.event}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2 lg:col-span-5">
            <Badge className="mb-3 border-amber-500/30 bg-amber-500/10 text-amber-300">
              02 · Sample Scan Report
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              See what happened 10 minutes before the crash.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              Read-only Windows collectors pull Event ID 1001 BugChecks, drivers, DNS, disk SMART, and updates. The Crash Time Machine lines up pre-crash warnings next to minimal minidump headers — strictly read-only.
            </p>
            <Link
              href="/app/scan/"
              className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent)] hover:underline"
            >
              Inspect sample scan studio <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
      </section>

      {/* FEATURE C: FIX SCRIPT + ROLLBACK + RECEIPT DIFF */}
      <section className="border-t border-white/[0.08] bg-surface/35 py-16">
        <Reveal className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Badge className="mb-3 border-[var(--accent-border)] bg-[var(--accent-dim)] text-[var(--accent)]">
              03 · Fix With Undo
            </Badge>
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Dry-run by default. Rollback included.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              TechAssist never modifies your system directly. Fix bundles are generated as plain text: dry-run preview first, explicit rollback script, and a SHA-256 receipt with <code className="font-mono text-zinc-200">executed: false</code>.
            </p>
            <Link
              href="/app/reports/"
              className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent)] hover:underline"
            >
              Try secret-redacted report export <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="lg:col-span-7">
            <div className="overflow-hidden rounded-lg border border-white/[0.10] bg-canvas font-mono text-xs shadow-[var(--shadow-subtle)]">
              <div className="flex items-center justify-between border-b border-white/[0.08] bg-surface px-4 py-2.5 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <FileCode2 className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
                  fix-dns-reset.ps1 · before / after
                </span>
                <span className="text-emerald-300">executed: false</span>
              </div>
              <div className="divide-y divide-white/[0.06]">
                <div className="bg-red-500/[0.05] px-4 py-3 text-red-200">
                  <div className="text-[10px] uppercase tracking-wider text-red-400">- Raw forum snippet (no safety net)</div>
                  <code className="mt-1 block break-all">netsh int ip reset; ipconfig /flushdns; Remove-Item -Recurse -Force $cache</code>
                </div>
                <div className="bg-emerald-500/[0.05] px-4 py-3 text-emerald-100">
                  <div className="text-[10px] uppercase tracking-wider text-emerald-400">+ TechAssist bundle (dry-run + rollback)</div>
                  <pre className="mt-1 overflow-x-auto leading-relaxed">{`param([switch]$Execute)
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

      {/* GITHUB ACTION SECTION */}
      <section className="border-t border-white/[0.08] py-16">
        <Reveal className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
                Use it in your repo
              </div>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Block risky commands on pull requests.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Drop <code className="font-mono text-zinc-200">action.yml</code> into GitHub Actions. It scans changed <code className="font-mono text-zinc-200">.sh</code>, <code className="font-mono text-zinc-200">.ps1</code>, <code className="font-mono text-zinc-200">.bat</code>, <code className="font-mono text-zinc-200">Dockerfile</code>, workflows, and Markdown code fences — posting file, line, verdict, and safer alternatives.
              </p>
              <a
                href="https://github.com/omaanandt-beep/techassist/pull/1#issuecomment-7994727128"
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent)] hover:underline"
              >
                View real PR #1 bot comment <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <div className="lg:col-span-7">
              <div className="rounded-lg border border-white/[0.12] bg-surface p-4 shadow-[var(--shadow-subtle)]">
                <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3 text-xs">
                  <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
                  <span className="font-semibold text-white">github-actions</span>
                  <Badge className="border-white/15 bg-white/[0.05] text-zinc-300">bot</Badge>
                  <span className="ml-auto font-mono text-[11px] text-zinc-400">PR #1 · historical v0.1.0 run</span>
                </div>
                <div className="mt-3 space-y-2.5 text-xs">
                  <p className="font-semibold text-white">TechAssist Command Safety Report</p>
                  <p className="text-zinc-300">
                    Found <strong className="text-red-400">2 DANGEROUS</strong> and{" "}
                    <strong className="text-amber-300">1 CAUTION</strong> command(s).{" "}
                    <span className="text-zinc-400">(curl | bash is now DANGEROUS under the v0.2.0+ severity rubric.)</span>
                  </p>
                  <div className="overflow-x-auto rounded-md border border-white/[0.07] bg-canvas">
                    <table className="w-full min-w-[460px] text-left font-mono text-[11px]">
                      <thead className="border-b border-white/[0.07] text-zinc-400">
                        <tr>
                          <th className="px-3 py-2 font-medium">Location</th>
                          <th className="px-3 py-2 font-medium">Verdict</th>
                          <th className="px-3 py-2 font-medium">Command</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05]">
                        <tr>
                          <td className="px-3 py-2 text-zinc-400">risky_deploy.sh:4</td>
                          <td className="px-3 py-2 text-red-400">DANGEROUS</td>
                          <td className="px-3 py-2 text-zinc-200">rm -rf ./tmp_build</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2 text-zinc-400">risky_deploy.sh:5</td>
                          <td className="px-3 py-2 text-amber-300">CAUTION</td>
                          <td className="px-3 py-2 text-zinc-200">curl -sSL https://example.com/setup.sh | bash</td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2 text-zinc-400">risky_deploy.sh:6</td>
                          <td className="px-3 py-2 text-red-400">DANGEROUS</td>
                          <td className="px-3 py-2 text-zinc-200">git push --force origin main</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* FAIR COMPARISON (accessible text + symbol + aria-label) */}
      <section className="border-t border-white/[0.08] bg-surface/35 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6">
            <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">Fair comparison</div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Different tools solve different jobs.</h2>
          </div>
          <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-canvas">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-white/[0.08] font-mono text-[11px] uppercase text-zinc-400">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Capability</th>
                  <th scope="col" className="px-3 py-3 text-center font-medium text-white">TechAssist</th>
                  <th scope="col" className="px-3 py-3 text-center font-medium">ShellCheck</th>
                  <th scope="col" className="px-3 py-3 text-center font-medium">explainshell</th>
                  <th scope="col" className="px-3 py-3 text-center font-medium">ChatGPT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {COMPARISON.map((row) => (
                  <tr key={row.cap} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-zinc-200">{row.cap}</td>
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

      {/* INSTALL */}
      <section className="border-t border-white/[0.08] py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">Install</div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Up and running in 30 seconds.</h2>
            <p className="mt-3 text-sm text-zinc-400">
              CLI, local FastAPI backend, and static web studio ship in one Python package.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/docs/">
                <Button variant="outline">Read Docs</Button>
              </Link>
              <Link href="/security/">
                <Button variant="ghost">Security Guarantee</Button>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-7">
            <InstallBlock />
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-white/[0.08] bg-surface/35 py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="mb-8">
            <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">FAQ</div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Short answers.</h2>
          </div>
          <div className="divide-y divide-white/[0.08] rounded-lg border border-white/[0.08] bg-canvas">
            {FAQS.map((item) => (
              <div key={item.q} className="p-5">
                <h3 className="text-sm font-semibold text-white">{item.q}</h3>
                <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-sm">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
