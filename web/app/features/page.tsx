import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, ExternalLink, FileCode2, ShieldCheck } from "lucide-react";
import { DeferredPasteGuard } from "@/components/command-extras";
import { ComparisonCell } from "@/components/comparison-cell";
import { Reveal } from "@/components/reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Features & Deep Dive",
  description:
    "Explore Paste-Guard, Windows Crash Time Machine, dry-run fix bundles with rollback, GitHub Action PR comments, and tool comparisons.",
};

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

export default function FeaturesPage() {
  return (
    <div className="min-w-0">
      <section className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6 sm:pt-12">
        <Badge className="mb-3 border-hairline-strong bg-accent text-accent-ink">
          Deep Dive
        </Badge>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Everything TechAssist can do.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
          Paste-Guard, read-only Windows crash timelines, dry-run fix bundles with rollback, PR safety comments, and an honest tool comparison.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/app/command/">
            <Button variant="default">Open Command Studio</Button>
          </Link>
          <Link href="/play/">
            <Button variant="outline">
              Interactive Lab &amp; Games <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
            </Button>
          </Link>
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

      {/* FEATURE 03: FIX SCRIPT + ROLLBACK + RECEIPT DIFF */}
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

      {/* GITHUB ACTION PR COMMENT */}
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

      {/* FAIR COMPARISON */}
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
    </div>
  );
}
