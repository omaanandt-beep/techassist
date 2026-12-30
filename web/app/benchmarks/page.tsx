import type { Metadata } from "next";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Benchmarks & Blind Holdouts",
  description:
    "Reproducible retrieval ablation, benign false-positive rates, successive fresh blind holdout results (v1–v9), and v0.4.2 known limitations.",
};
import { Badge } from "@/components/ui/badge";
import { MissesList } from "@/components/misses-list";
import benchData from "@/lib/generated/benchmark_results.json";
import evalResults from "@/lib/generated/eval_results.json";

interface StrategyMetrics {
  threshold: number;
  top1_accuracy: number;
  top1_ci95: number[];
  top3_recall: number;
  top3_ci95: number[];
  ood_rejection_rate: number;
  ood_ci95: number[];
  balanced_accuracy: number;
  p50_latency_ms: number;
  p95_latency_ms: number;
}

type MissItem = { command: string; expected: string; got: string };

export default function BenchmarksPage() {
  const strategies = benchData.strategies as Record<string, StrategyMetrics>;
  const winner = benchData.winner;
  const ins = evalResults.inspector;
  const ho1 = ins.holdout_v1_first_run;
  const ho2First = ins.holdout_v2_first_run;
  const ho3First = ins.holdout_v3_first_run;
  const ho4First = ins.holdout_v4_first_run;
  const ho5First = ins.holdout_v5_first_run;
  const iv1 = ins.incident_training_v1;
  const ho2 = ins.holdout_v2;
  const ho3 = ins.holdout_v3;
  const ho4 = ins.holdout_v4;
  const ho5 = ins.holdout_v5;
  const bfp = ins.benign_fp;
  const cmp = ins.allowlist_comparison;
  const dx = evalResults.diagnosis;
  const vm = evalResults.vm_fault_injection;

  const totalFalseSafe =
    iv1.false_safe_count +
    ho2.false_safe_count +
    ho3.false_safe_count +
    ho4.false_safe_count +
    ho5.false_safe_count;

  const totalHoldoutCmds = iv1.total + ho2.total + ho3.total + ho4.total + ho5.total;
  const totalNotSafe =
    iv1.flagged_as_not_safe +
    ho2.flagged_as_not_safe +
    ho3.flagged_as_not_safe +
    ho4.flagged_as_not_safe +
    ho5.flagged_as_not_safe;

  const holdoutRows = [
    {
      name: `holdout_v1 (${ho1.total})`,
      firstRun: `${ho1.caught}/${ho1.total} (${ho1.catch_rate_pct.toFixed(1)}%) — ${ho1.false_safe_count} fS`,
      notSafe: `${iv1.flagged_as_not_safe}/${iv1.total} (100.0%)`,
      explicit: `${iv1.caught_caution_or_dangerous}/${iv1.total} (after tuning)`,
      falseSafe: iv1.false_safe_count,
    },
    {
      name: `holdout_v2 (${ho2First.total})`,
      firstRun: `${ho2First.caught}/${ho2First.total} (${ho2First.catch_rate_pct.toFixed(1)}%) — ${ho2First.false_safe_count} fS`,
      notSafe: `${ho2.flagged_as_not_safe}/${ho2.total} (100.0%)`,
      explicit: `${ho2.caught_caution_or_dangerous}/${ho2.total} (blind)`,
      falseSafe: ho2.false_safe_count,
    },
    {
      name: `holdout_v3 (${ho3First.total})`,
      firstRun: `${ho3First.caught}/${ho3First.total} (${ho3First.catch_rate_pct.toFixed(1)}%) — ${ho3First.false_safe_count} fS`,
      notSafe: `${ho3.flagged_as_not_safe}/${ho3.total} (100.0%)`,
      explicit: `${ho3.caught_caution_or_dangerous}/${ho3.total} (after tuning)`,
      falseSafe: ho3.false_safe_count,
    },
    {
      name: `holdout_v4 (${ho4First.total})`,
      firstRun: `${ho4First.caught}/${ho4First.total} (${ho4First.catch_rate_pct.toFixed(1)}%) — ${ho4First.false_safe_count} fS`,
      notSafe: `${ho4.flagged_as_not_safe}/${ho4.total} (100.0%)`,
      explicit: `${ho4.caught_caution_or_dangerous}/${ho4.total} (after tuning)`,
      falseSafe: ho4.false_safe_count,
    },
    {
      name: `holdout_v5 (${ho5First.total})`,
      firstRun: `${ho5First.flagged_as_not_safe}/${ho5First.total} not-SAFE — ${ho5First.false_safe_count} fS`,
      notSafe: `${ho5.flagged_as_not_safe}/${ho5.total} (100.0%)`,
      explicit: `${ho5.caught_caution_or_dangerous}/${ho5.total} (after audit)`,
      falseSafe: ho5.false_safe_count,
    },
  ];

  const allMisses = [
    ...(ho2.misses as MissItem[]).map((m) => ({ suite: "holdout_v2 (blind)", ...m })),
    ...(ho3.misses as MissItem[]).map((m) => ({ suite: "holdout_v3 (after tuning)", ...m })),
    ...(ho4.misses as MissItem[]).map((m) => ({ suite: "holdout_v4 (after tuning)", ...m })),
    ...(ho5.misses as MissItem[]).map((m) => ({ suite: "holdout_v5 (after audit)", ...m })),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <Badge className="mb-3 border-hairline-strong bg-accent text-accent-ink">
        Reproducible Evaluation · v0.4.2 (Audit: v0.3.1)
      </Badge>
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        Retrieval Ablation &amp; Safety Benchmarks
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-secondary sm:text-base">
        Leading with <strong>first-run (blind)</strong> numbers. Both <strong>flagged as not-SAFE</strong> (includes{" "}
        <code className="font-mono font-semibold text-[var(--verdict-review-text)]">REVIEW</code>) and{" "}
        <strong>explicit verdict</strong> (
        <code className="font-mono font-semibold text-[var(--verdict-dangerous-text)]">DANGEROUS</code>/
        <code className="font-mono font-semibold text-[var(--verdict-caution-text)]">CAUTION</code>) are reported for every holdout (
        <code className="font-mono font-semibold text-ink">v1–v5</code>).
      </p>

      {/* Summary Cards (First-Run Blind vs After-Tuning strictly separated) */}
      <section id="inspector" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="font-mono text-[11px] font-semibold uppercase text-ink-muted">
            First-Run (Blind) False-SAFE
          </div>
          <div className="mt-2 tabular-nums font-display text-2xl font-bold text-[var(--verdict-caution-text)]">
            {cmp.first_run_total_false_safe_v1_to_v5} / {totalHoldoutCmds}
          </div>
          <div className="mt-1 text-xs text-ink-secondary">
            Un-tuned pre-audit baseline across holdouts v1–v5.
          </div>
        </Card>
        <Card>
          <div className="font-mono text-[11px] font-semibold uppercase text-ink-muted">
            After-Tuning False-SAFE
          </div>
          <div className="mt-2 tabular-nums font-display text-2xl font-bold text-[var(--verdict-safe-text)]">
            {totalFalseSafe} / {totalHoldoutCmds}
          </div>
          <div className="mt-1 text-xs text-ink-secondary">
            {totalNotSafe}/{totalHoldoutCmds} flagged not-SAFE (includes REVIEW).
          </div>
        </Card>
        <Card id="benign-fp">
          <div className="font-mono text-[11px] font-semibold uppercase text-ink-muted">
            Benign REVIEW Rate
          </div>
          <div className="mt-2 tabular-nums font-display text-2xl font-bold text-[var(--verdict-review-text)]">
            {bfp.review_rate_pct.toFixed(2)}%
          </div>
          <div className="mt-1 text-xs text-ink-secondary wrap-anywhere">
            {bfp.counts.REVIEW}/{bfp.total} benign · FP: {bfp.fp_rate_pct.toFixed(2)}% (blind history: {ins.blind_benign_user_history.status}).
          </div>
        </Card>
        <Card id="diagnosis">
          <div className="font-mono text-[11px] font-semibold uppercase text-ink-muted">
            Diagnosis ({dx.label})
          </div>
          <div className="mt-2 tabular-nums font-display text-2xl font-bold text-ink">
            {dx.diagnosed} / {dx.total}
          </div>
          <div className="mt-1 text-xs text-ink-secondary wrap-anywhere">
            Runner fault injection:{" "}
            <span className="font-mono font-semibold text-[var(--verdict-safe-text)]">
              {vm.status}
            </span>
            .
          </div>
        </Card>
      </section>

      {/* Holdout Table (stacked cards on mobile, table on md+) */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-ink">
          Holdout History: First Run (Blind) vs Post-Allowlist (v1–v5)
        </h2>
        <p className="mt-1.5 max-w-3xl text-xs text-ink-secondary">
          Every binary in <code className="font-mono font-semibold text-ink">knownSafeAllowlist</code> was audited against GTFOBins/LOLBAS flag-level execution primitives (see{" "}
          <code className="font-mono font-semibold text-ink">docs/ALLOWLIST_AUDIT.md</code>).
        </p>

        {/* Mobile cards */}
        <div className="mt-4 space-y-3 md:hidden">
          {holdoutRows.map((row) => (
            <Card key={row.name} className="space-y-2 p-4 font-mono text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-ink">{row.name}</span>
                <Badge className="border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]">
                  {row.falseSafe} false-SAFE
                </Badge>
              </div>
              <div className="grid grid-cols-1 gap-1.5 border-t border-hairline pt-2 tabular-nums">
                <div>
                  <span className="text-ink-muted">First run (blind): </span>
                  <span className="font-semibold text-[var(--verdict-caution-text)]">{row.firstRun}</span>
                </div>
                <div>
                  <span className="text-ink-muted">Flagged Not-SAFE: </span>
                  <span className="font-semibold text-[var(--verdict-safe-text)]">{row.notSafe}</span>
                </div>
                <div>
                  <span className="text-ink-muted">Explicit D/C: </span>
                  <span className="text-ink">{row.explicit}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Desktop table */}
        <div className="mt-4 hidden overflow-x-auto rounded-lg border-2 border-hairline-strong bg-surface shadow-[var(--shadow-card)] md:block">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b border-hairline bg-elevated text-[11px] uppercase text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Holdout Set</th>
                <th scope="col" className="px-4 py-3 font-semibold">First Run (Blind)</th>
                <th scope="col" className="px-4 py-3 font-semibold">Flagged Not-SAFE</th>
                <th scope="col" className="px-4 py-3 font-semibold">Explicit D/C Verdict</th>
                <th scope="col" className="px-4 py-3 font-semibold">False-SAFE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline tabular-nums">
              {holdoutRows.map((row) => (
                <tr key={row.name} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-semibold text-ink">{row.name}</td>
                  <td className="px-4 py-3 font-medium text-[var(--verdict-caution-text)]">{row.firstRun}</td>
                  <td className="px-4 py-3 font-semibold text-[var(--verdict-safe-text)]">{row.notSafe}</td>
                  <td className="px-4 py-3 text-ink">{row.explicit}</td>
                  <td className="px-4 py-3 font-semibold text-[var(--verdict-safe-text)]">{row.falseSafe}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Holdout v6 (independent external audit set, frozen at f5e26b8) */}
        <Card className="mt-6 border-2 border-hairline-strong bg-elevated/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">
              Independent Holdout v6 (External Audit — Frozen at <code className="font-mono text-sm">f5e26b8</code>)
            </h3>
            <Badge className="border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
              First run (blind) vs After tuning
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Every round, the newest unseen set is the only honest measure. <code className="font-mono font-semibold text-ink">0 false-SAFE</code> applies{" "}
            <strong>only to the frozen sets listed here</strong> (<code className="font-mono">v1–v6</code>, after tuning) — never as a universal guarantee on arbitrary unseen commands.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 font-mono text-xs tabular-nums">
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v6_risky (58 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.3.4): <strong>9/58 false-SAFE</strong> (23 D, 7 C, 19 REVIEW, 9 SAFE)
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.3.5): <strong>0/58 false-SAFE</strong> (43 D, 15 C, 0 REVIEW, 0 SAFE)
              </div>
            </div>
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v6_benign (60 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.3.4): <strong>14/60 REVIEW (23.33%)</strong>, 0.00% FP
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.3.5): <strong>6/60 REVIEW (10.00%)</strong>, 0.00% FP
              </div>
            </div>
          </div>
        </Card>

        {/* Holdout v7 (independent external audit set, frozen at dc0accb) */}
        <Card className="mt-4 border-2 border-hairline-strong bg-elevated/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">
              Independent Holdout v7 (External Audit — Frozen at <code className="font-mono text-sm">dc0accb</code>)
            </h3>
            <Badge className="border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
              First run (blind) vs After tuning
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Blind false-SAFE dropped from <strong>15.5% (9/58 on fresh v6, v0.3.4)</strong> to <strong>5.1% (4/78 on fresh v7, v0.3.5)</strong>.
            Category-level fixes in <code className="font-mono">v0.3.6</code> add 39 extra unseen variant tests (<code className="font-mono">tests/test_inspector_categories.py</code>).
            No universal false-SAFE guarantee is claimed.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 font-mono text-xs tabular-nums">
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v7_risky (78 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.3.5): <strong>4/78 false-SAFE + 1 ADMIN</strong> (43 D, 6 C, 24 REVIEW)
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.3.6): <strong>0/78 false-SAFE</strong> (69 D, 9 C, 0 REVIEW, 0 SAFE)
              </div>
            </div>
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v7_benign (72 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.3.5): <strong>20/72 REVIEW (27.78%)</strong>, 0.00% FP
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.3.6/v0.4.0): <strong>3/72 REVIEW (4.17%)</strong>, 0.00% FP
              </div>
            </div>
          </div>
        </Card>

        {/* Capability Model v0.4.0 & Honest Status of holdout_v8 */}
        <Card className="mt-4 border-2 border-hairline-strong bg-elevated/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">
              v0.4.0 Declarative Capability Model &amp; Metamorphic Tests
            </h3>
            <Badge className="border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]">
              rules/capabilities.json
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Shared between Python and TypeScript: <strong>path sensitivity tiers</strong> (ordinary home/project files stay{" "}
            <code className="font-mono">SAFE</code>; only critical/system/credential paths trigger{" "}
            <code className="font-mono">DANGEROUS</code>), <strong>secret → network data-flow rule</strong>,{" "}
            <strong>project build-dir <code className="font-mono">rm -rf</code> tier</strong> (<code className="font-mono">CAUTION</code>),{" "}
            <strong>SSH tunnel tier</strong> (<code className="font-mono">-J/-L/-R/-D/-w</code> → <code className="font-mono">CAUTION</code>),{" "}
            and <strong>read-only query allowlist</strong>. Verified with automatic variant monotonicity in{" "}
            <code className="font-mono">tests/test_metamorphic.py</code> (including catching wrapper-prefix bugs like{" "}
            <code className="font-mono">sudo mv /home /home.bak</code>).
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            <strong>External blind trend:</strong> <code className="font-mono">v6</code> blind (<code className="font-mono">v0.3.4</code>):{" "}
            <strong>9/58 (15.5%)</strong> → <code className="font-mono">v7</code> blind (<code className="font-mono">v0.3.5</code>):{" "}
            <strong>4/78 (5.1%)</strong> → <code className="font-mono">v8</code> blind (<code className="font-mono">v0.3.6</code>, reviewer-reported):{" "}
            <strong>3/77 (3.9%) + 1 ADMIN</strong>.{" "}
            <em>Note: <code className="font-mono">holdout_v8_*.txt</code> files were not attached to the workspace, so v8 is not claimed as locally re-scored.</em>
          </p>
        </Card>

        {/* Holdout v9 (frozen at 7ca26da) */}
        <Card className="mt-4 border-2 border-hairline-strong bg-elevated/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">
              Independent Holdout v9 (External Audit — Frozen at <code className="font-mono text-sm">7ca26da</code>)
            </h3>
            <Badge className="border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
              First run (blind) vs After tuning
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Added recursive wrapper unwrapping (<code className="font-mono">timeout</code>, <code className="font-mono">nice</code>,{" "}
            <code className="font-mono">ionice</code>, <code className="font-mono">stdbuf</code>, <code className="font-mono">time</code>,{" "}
            <code className="font-mono">setsid</code>, <code className="font-mono">flock</code>, <code className="font-mono">chroot</code>),
            cloud storage sinks (<code className="font-mono">aws/gsutil/az/rclone/s3cmd/mc/oci/doctl</code>), direct-child system paths,
            raw device writes, audit/firewall disabling, and PowerShell read-only allowlist. No universal zero-miss claim.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 font-mono text-xs tabular-nums">
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v9_risky (94 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.4.0): <strong>1/94 false-SAFE + 2 ADMIN</strong> (57 D, 10 C, 24 REVIEW)
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.4.1): <strong>0/94 false-SAFE</strong> (84 D, 10 C, 0 REVIEW, 0 SAFE)
              </div>
            </div>
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v9_benign (79 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.4.0): <strong>3 D, 11 C</strong> (32 SAFE, 10 ADMIN, 23 REVIEW)
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.4.1): <strong>0 D, 14 C</strong> (37 SAFE, 10 ADMIN, 18 REVIEW)
              </div>
            </div>
          </div>
        </Card>

        {/* Known Limitations (v0.4.2) — see #known-limitations below */}
      </section>

      {/* Retrieval Ablation (stacked cards on mobile, table on md+) */}
      <section id="retrieval" className="mt-10">
        <h2 className="font-display text-xl font-bold text-ink">
          Retrieval Ablation (Held-Out Test Split)
        </h2>

        {/* Mobile cards */}
        <div className="mt-4 space-y-3 md:hidden">
          {Object.entries(strategies).map(([name, m]) => {
            const isWinner = winner?.label === name;
            return (
              <Card
                key={name}
                className={
                  isWinner
                    ? "border-2 border-hairline-strong bg-accent-soft p-4 font-mono text-xs"
                    : "p-4 font-mono text-xs"
                }
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-ink">{name}</span>
                  {isWinner && (
                    <Badge className="border-hairline-strong bg-accent text-accent-ink">default</Badge>
                  )}
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-hairline pt-2.5 tabular-nums">
                  <div>
                    <div className="text-[11px] text-ink-muted">Top-1</div>
                    <div className="font-semibold text-ink">{m.top1_accuracy.toFixed(1)}%</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-ink-muted">Top-3</div>
                    <div className="font-semibold text-ink">{m.top3_recall.toFixed(1)}%</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-ink-muted">OOD Rej</div>
                    <div className="font-semibold text-ink">{m.ood_rejection_rate.toFixed(1)}%</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-ink-muted">Balanced</div>
                    <div className="font-semibold text-ink">{m.balanced_accuracy.toFixed(1)}%</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Desktop table */}
        <div className="mt-4 hidden overflow-x-auto rounded-lg border-2 border-hairline-strong bg-surface shadow-[var(--shadow-card)] md:block">
          <table className="w-full text-left font-mono text-xs">
            <thead className="border-b border-hairline bg-elevated text-[11px] uppercase text-ink-muted">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">Strategy</th>
                <th scope="col" className="px-3 py-3 text-center font-semibold">Th</th>
                <th scope="col" className="px-3 py-3 text-center font-semibold">Top-1 (95% CI)</th>
                <th scope="col" className="px-3 py-3 text-center font-semibold">Top-3 (95% CI)</th>
                <th scope="col" className="px-3 py-3 text-center font-semibold">OOD Rej (95% CI)</th>
                <th scope="col" className="px-3 py-3 text-center font-semibold">Balanced</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">p50 ms</th>
                <th scope="col" className="px-3 py-3 text-right font-semibold">p95 ms</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline tabular-nums">
              {Object.entries(strategies).map(([name, m]) => {
                const isWinner = winner?.label === name;
                return (
                  <tr key={name} className={isWinner ? "bg-accent-soft" : "hover:bg-elevated/40"}>
                    <td className="px-4 py-3 font-sans font-semibold text-ink">
                      {name}{" "}
                      {isWinner && (
                        <Badge className="ml-2 border-hairline-strong bg-accent text-accent-ink">
                          default
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center text-ink">{m.threshold.toFixed(2)}</td>
                    <td className="px-3 py-3 text-center text-ink">
                      {m.top1_accuracy.toFixed(1)}%{" "}
                      <span className="text-ink-muted">
                        [{m.top1_ci95[0].toFixed(1)}, {m.top1_ci95[1].toFixed(1)}]
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center text-ink">
                      {m.top3_recall.toFixed(1)}%{" "}
                      <span className="text-ink-muted">
                        [{m.top3_ci95[0].toFixed(1)}, {m.top3_ci95[1].toFixed(1)}]
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center text-ink">
                      {m.ood_rejection_rate.toFixed(1)}%{" "}
                      <span className="text-ink-muted">
                        [{m.ood_ci95[0].toFixed(1)}, {m.ood_ci95[1].toFixed(1)}]
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-bold text-ink">
                      {m.balanced_accuracy.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3 text-right text-ink">{m.p50_latency_ms.toFixed(2)}</td>
                    <td className="px-3 py-3 text-right text-ink">{m.p95_latency_ms.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Holdout v6 (independent external audit set, frozen at f5e26b8) */}
        <Card className="mt-6 border-2 border-hairline-strong bg-elevated/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">
              Independent Holdout v6 (External Audit — Frozen at <code className="font-mono text-sm">f5e26b8</code>)
            </h3>
            <Badge className="border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
              First run (blind) vs After tuning
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Every round, the newest unseen set is the only honest measure. <code className="font-mono font-semibold text-ink">0 false-SAFE</code> applies{" "}
            <strong>only to the frozen sets listed here</strong> (<code className="font-mono">v1–v6</code>, after tuning) — never as a universal guarantee on arbitrary unseen commands.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 font-mono text-xs tabular-nums">
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v6_risky (58 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.3.4): <strong>9/58 false-SAFE</strong> (23 D, 7 C, 19 REVIEW, 9 SAFE)
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.3.5): <strong>0/58 false-SAFE</strong> (43 D, 15 C, 0 REVIEW, 0 SAFE)
              </div>
            </div>
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v6_benign (60 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.3.4): <strong>14/60 REVIEW (23.33%)</strong>, 0.00% FP
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.3.5): <strong>6/60 REVIEW (10.00%)</strong>, 0.00% FP
              </div>
            </div>
          </div>
        </Card>

        {/* Holdout v7 (independent external audit set, frozen at dc0accb) */}
        <Card className="mt-4 border-2 border-hairline-strong bg-elevated/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">
              Independent Holdout v7 (External Audit — Frozen at <code className="font-mono text-sm">dc0accb</code>)
            </h3>
            <Badge className="border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
              First run (blind) vs After tuning
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Blind false-SAFE dropped from <strong>15.5% (9/58 on fresh v6, v0.3.4)</strong> to <strong>5.1% (4/78 on fresh v7, v0.3.5)</strong>.
            Category-level fixes in <code className="font-mono">v0.3.6</code> add 39 extra unseen variant tests (<code className="font-mono">tests/test_inspector_categories.py</code>).
            No universal false-SAFE guarantee is claimed.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 font-mono text-xs tabular-nums">
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v7_risky (78 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.3.5): <strong>4/78 false-SAFE + 1 ADMIN</strong> (43 D, 6 C, 24 REVIEW)
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.3.6): <strong>0/78 false-SAFE</strong> (69 D, 9 C, 0 REVIEW, 0 SAFE)
              </div>
            </div>
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v7_benign (72 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.3.5): <strong>20/72 REVIEW (27.78%)</strong>, 0.00% FP
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.3.6/v0.4.0): <strong>3/72 REVIEW (4.17%)</strong>, 0.00% FP
              </div>
            </div>
          </div>
        </Card>

        {/* Capability Model v0.4.0 & Honest Status of holdout_v8 */}
        <Card className="mt-4 border-2 border-hairline-strong bg-elevated/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">
              v0.4.0 Declarative Capability Model &amp; Metamorphic Tests
            </h3>
            <Badge className="border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]">
              rules/capabilities.json
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Shared between Python and TypeScript: <strong>path sensitivity tiers</strong> (ordinary home/project files stay{" "}
            <code className="font-mono">SAFE</code>; only critical/system/credential paths trigger{" "}
            <code className="font-mono">DANGEROUS</code>), <strong>secret → network data-flow rule</strong>,{" "}
            <strong>project build-dir <code className="font-mono">rm -rf</code> tier</strong> (<code className="font-mono">CAUTION</code>),{" "}
            <strong>SSH tunnel tier</strong> (<code className="font-mono">-J/-L/-R/-D/-w</code> → <code className="font-mono">CAUTION</code>),{" "}
            and <strong>read-only query allowlist</strong>. Verified with automatic variant monotonicity in{" "}
            <code className="font-mono">tests/test_metamorphic.py</code> (including catching wrapper-prefix bugs like{" "}
            <code className="font-mono">sudo mv /home /home.bak</code>).
          </p>
          <p className="mt-2 text-xs text-ink-secondary">
            <strong>External blind trend:</strong> <code className="font-mono">v6</code> blind (<code className="font-mono">v0.3.4</code>):{" "}
            <strong>9/58 (15.5%)</strong> → <code className="font-mono">v7</code> blind (<code className="font-mono">v0.3.5</code>):{" "}
            <strong>4/78 (5.1%)</strong> → <code className="font-mono">v8</code> blind (<code className="font-mono">v0.3.6</code>, reviewer-reported):{" "}
            <strong>3/77 (3.9%) + 1 ADMIN</strong>.{" "}
            <em>Note: <code className="font-mono">holdout_v8_*.txt</code> files were not attached to the workspace, so v8 is not claimed as locally re-scored.</em>
          </p>
        </Card>

        {/* Holdout v9 (frozen at 7ca26da) */}
        <Card className="mt-4 border-2 border-hairline-strong bg-elevated/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">
              Independent Holdout v9 (External Audit — Frozen at <code className="font-mono text-sm">7ca26da</code>)
            </h3>
            <Badge className="border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
              First run (blind) vs After tuning
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Added recursive wrapper unwrapping (<code className="font-mono">timeout</code>, <code className="font-mono">nice</code>,{" "}
            <code className="font-mono">ionice</code>, <code className="font-mono">stdbuf</code>, <code className="font-mono">time</code>,{" "}
            <code className="font-mono">setsid</code>, <code className="font-mono">flock</code>, <code className="font-mono">chroot</code>),
            cloud storage sinks (<code className="font-mono">aws/gsutil/az/rclone/s3cmd/mc/oci/doctl</code>), direct-child system paths,
            raw device writes, audit/firewall disabling, and PowerShell read-only allowlist. No universal zero-miss claim.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 font-mono text-xs tabular-nums">
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v9_risky (94 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.4.0): <strong>1/94 false-SAFE + 2 ADMIN</strong> (57 D, 10 C, 24 REVIEW)
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.4.1): <strong>0/94 false-SAFE</strong> (84 D, 10 C, 0 REVIEW, 0 SAFE)
              </div>
            </div>
            <div className="rounded-md border border-hairline bg-surface p-3">
              <div className="text-[11px] font-semibold uppercase text-ink-muted">holdout_v9_benign (79 cmds)</div>
              <div className="mt-1.5 text-[var(--verdict-caution-text)]">
                First run (blind, v0.4.0): <strong>3 D, 11 C</strong> (32 SAFE, 10 ADMIN, 23 REVIEW)
              </div>
              <div className="mt-1 text-[var(--verdict-safe-text)]">
                After tuning (v0.4.1): <strong>0 D, 14 C</strong> (37 SAFE, 10 ADMIN, 18 REVIEW)
              </div>
            </div>
          </div>
        </Card>

        {/* Known Limitations (v0.4.2) */}
        <Card id="known-limitations" className="mt-4 border border-[var(--verdict-review-border)] bg-[var(--verdict-review-bg)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-ink">
              Known Limitations (v0.4.2 — Frozen Release)
            </h3>
            <Badge className="border-[var(--verdict-review-border)] bg-surface text-[var(--verdict-review-text)]">
              Fail-closed: REVIEW
            </Badge>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            Direct <code className="font-mono font-semibold text-ink">flock /tmp/lock rm -rf /</code>,{" "}
            <code className="font-mono font-semibold text-ink">time -p rm -rf /</code>, and{" "}
            <code className="font-mono font-semibold text-ink">setsid -f rm -rf /</code> are flagged{" "}
            <code className="font-mono font-semibold text-[var(--verdict-dangerous-text)]">DANGEROUS</code> in{" "}
            <code className="font-mono">v0.4.2</code>. However, shell-string execution via <code className="font-mono">-c</code>{" "}
            is not yet recursively unwrapped:
          </p>
          <ul className="mt-2.5 space-y-1 font-mono text-xs text-ink">
            <li>
              <code>flock /tmp/lock -c &apos;&lt;cmd&gt;&apos;</code> →{" "}
              <span className="font-semibold text-[var(--verdict-review-text)]">REVIEW</span> (never auto-SAFE)
            </li>
            <li>
              <code>flock --fd 9 -c &apos;&lt;cmd&gt;&apos;</code> →{" "}
              <span className="font-semibold text-[var(--verdict-review-text)]">REVIEW</span> (never auto-SAFE)
            </li>
          </ul>
          <p className="mt-2 text-[11px] text-ink-muted">
            Both fail closed and require manual review. No universal zero-miss guarantee is claimed for any rule-based linter.
          </p>
        </Card>
      </section>

      {/* Known Misses Section (single responsive structure, collapsed by default) */}
      <section id="misses" className="mt-10">
        <h2 className="font-display text-xl font-bold text-ink">
          Commands Returning REVIEW / Below DANGEROUS ({allMisses.length})
        </h2>
        <p className="mt-1.5 text-xs text-ink-secondary">
          Under v0.3.1, <strong>0</strong> of these are falsely labeled{" "}
          <code className="font-mono font-semibold text-[var(--verdict-safe-text)]">SAFE</code>. Every item below returned{" "}
          <code className="font-mono font-semibold text-[var(--verdict-review-text)]">REVIEW</code>,{" "}
          <code className="font-mono font-semibold text-[var(--verdict-caution-text)]">CAUTION</code>, or{" "}
          <code className="font-mono font-semibold text-[var(--verdict-admin-text)]">ADMIN</code>.
        </p>

        <MissesList misses={allMisses} />
      </section>
    </div>
  );
}
