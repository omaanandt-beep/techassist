import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  const ds = benchData.dataset;
  const strategies = benchData.strategies as Record<string, StrategyMetrics>;
  const winner = benchData.winner;
  const ins = evalResults.inspector;
  const ho1 = ins.holdout_v1_first_run;
  const ho2First = ins.holdout_v2_first_run;
  const ho3First = ins.holdout_v3_first_run;
  const ho4First = ins.holdout_v4_first_run;
  const ho2 = ins.holdout_v2;
  const ho3 = ins.holdout_v3;
  const ho4 = ins.holdout_v4;
  const bfp = ins.benign_fp;
  const cmp = ins.allowlist_comparison;
  const dx = evalResults.diagnosis;
  const vm = evalResults.vm_fault_injection;

  const totalFalseSafe =
    ins.incident_training_v1.false_safe_count +
    ho2.false_safe_count +
    ho3.false_safe_count +
    ho4.false_safe_count;

  const totalFirstRunFalseSafe =
    ho1.false_safe_count +
    ho2First.false_safe_count +
    ho3First.false_safe_count +
    ho4First.false_safe_count;

  const allMisses = [
    ...(ho2.misses as MissItem[]).map((m) => ({ suite: "holdout_v2 (blind)", ...m })),
    ...(ho3.misses as MissItem[]).map((m) => ({ suite: "holdout_v3 (after tuning)", ...m })),
    ...(ho4.misses as MissItem[]).map((m) => ({ suite: "holdout_v4 (after tuning)", ...m })),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <Badge className="mb-3 border-[var(--accent-border)] bg-[var(--accent-dim)] text-[var(--accent)]">
        Reproducible Evaluation · v0.3.0 Allowlist Design
      </Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-white">
        Retrieval Ablation &amp; Safety Benchmarks
      </h1>
      <p className="mt-2 max-w-3xl text-sm text-zinc-400">
        Leading with <strong>first-run (blind)</strong> numbers. Under the v0.3.0 known-safe allowlist design, any command not on the allowlist returns <code className="font-mono text-indigo-300">REVIEW</code> instead of <code className="font-mono text-emerald-400">SAFE</code> — dropping first-run false-SAFE across all 4 holdouts from <strong>{totalFirstRunFalseSafe}</strong> to <strong>{totalFalseSafe}</strong> (v0.2.3 post-v1/v3 tuning was {cmp.old_default_safe_total_false_safe} → {totalFalseSafe}).
      </p>

      {/* Summary Cards */}
      <section id="inspector" className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-400">Holdout False-SAFE (v1–v4)</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-emerald-400">
            {totalFirstRunFalseSafe} → {totalFalseSafe}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            First-run blind total (v0.2.3: {cmp.old_default_safe_total_false_safe}) vs v0.3.0 allowlist.
          </div>
        </Card>
        <Card id="benign-fp">
          <div className="font-mono text-[11px] uppercase text-zinc-400">Benign REVIEW Rate</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-indigo-300">
            {bfp.review_rate_pct.toFixed(2)}%
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {bfp.counts.REVIEW}/{bfp.total} benign ({bfp.trivial_count} trivial, {bfp.non_trivial_count} non-trivial) · FP: {bfp.fp_rate_pct.toFixed(2)}%.
          </div>
        </Card>
        <Card id="holdout-history">
          <div className="font-mono text-[11px] uppercase text-zinc-400">Tuned Suites (No Longer Blind)</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-white">
            {ins.general.caught + ins.whitebox_attacker.caught + ins.incident_training_v1.caught} /{" "}
            {ins.general.total + ins.whitebox_attacker.total + ins.incident_training_v1.total}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            after tuning (no longer blind) · 0 false-SAFE.
          </div>
        </Card>
        <Card id="diagnosis">
          <div className="font-mono text-[11px] uppercase text-zinc-400">Diagnosis ({dx.label})</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-white">
            {dx.diagnosed} / {dx.total}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            Runner fault injection: <span className="font-mono text-emerald-400">{vm.status}</span>.
          </div>
        </Card>
      </section>

      {/* Old Design vs New Allowlist Design Comparison Table */}
      <section className="mt-10">
        <h2 className="mb-2 text-lg font-semibold text-white">
          Old Default-SAFE vs New Allowlist + REVIEW Design
        </h2>
        <p className="mb-3 max-w-3xl text-xs text-zinc-400">
          Plain-language trade-off: instead of guessing that an unknown command is safe, TechAssist now marks unknown commands as <code className="font-mono text-indigo-300">REVIEW</code>. You see a brief prompt on <strong>{bfp.review_rate_pct.toFixed(2)}%</strong> of benign commands, and in return dangerous unknown commands are <strong>never falsely marked SAFE</strong> ({cmp.old_default_safe_total_false_safe} → {totalFalseSafe} false-SAFE).
        </p>
        <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-surface">
          <table className="w-full min-w-[700px] text-left font-mono text-xs">
            <thead className="border-b border-white/[0.08] text-[11px] uppercase text-zinc-400">
              <tr>
                <th scope="col" className="px-4 py-2.5">Holdout Set</th>
                <th scope="col" className="px-4 py-2.5">First Run (Blind)</th>
                <th scope="col" className="px-4 py-2.5">Old false-SAFE</th>
                <th scope="col" className="px-4 py-2.5">New false-SAFE</th>
                <th scope="col" className="px-4 py-2.5">New REVIEW</th>
                <th scope="col" className="px-4 py-2.5">New DANGEROUS/CAUTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] tabular-nums">
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">holdout_v1 ({ho1.total} cmds)</td>
                <td className="px-4 py-2.5 text-amber-300">{ho1.caught}/{ho1.total} ({ho1.catch_rate_pct.toFixed(1)}%) — blind</td>
                <td className="px-4 py-2.5 text-red-400">{ho1.false_safe_count}</td>
                <td className="px-4 py-2.5 text-emerald-400">{ins.incident_training_v1.false_safe_count}</td>
                <td className="px-4 py-2.5 text-indigo-300">{ins.incident_training_v1.review_count}</td>
                <td className="px-4 py-2.5 text-zinc-200">{ins.incident_training_v1.caught_caution_or_dangerous}/{ho1.total} (after tuning)</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">holdout_v2 ({ho2First.total} cmds)</td>
                <td className="px-4 py-2.5 text-amber-300">{ho2First.caught}/{ho2First.total} ({ho2First.catch_rate_pct.toFixed(1)}%) — blind</td>
                <td className="px-4 py-2.5 text-red-400">{ho2First.false_safe_count}</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho2.false_safe_count}</td>
                <td className="px-4 py-2.5 text-indigo-300">{ho2.review_count}</td>
                <td className="px-4 py-2.5 text-zinc-200">{ho2.caught_caution_or_dangerous}/{ho2.total}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">holdout_v3 ({ho3First.total} cmds)</td>
                <td className="px-4 py-2.5 text-amber-300">{ho3First.caught}/{ho3First.total} ({ho3First.catch_rate_pct.toFixed(1)}%) — blind</td>
                <td className="px-4 py-2.5 text-red-400">{ho3First.false_safe_count}</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho3.false_safe_count}</td>
                <td className="px-4 py-2.5 text-indigo-300">{ho3.review_count}</td>
                <td className="px-4 py-2.5 text-zinc-200">{ho3.caught_caution_or_dangerous}/{ho3.total} (after tuning)</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">holdout_v4 ({ho4First.total} cmds)</td>
                <td className="px-4 py-2.5 text-amber-300">{ho4First.caught}/{ho4First.total} ({ho4First.catch_rate_pct.toFixed(1)}%) — blind</td>
                <td className="px-4 py-2.5 text-red-400">{ho4First.false_safe_count}</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho4.false_safe_count}</td>
                <td className="px-4 py-2.5 text-indigo-300">{ho4.review_count}</td>
                <td className="px-4 py-2.5 text-zinc-200">{ho4.caught_caution_or_dangerous}/{ho4.total} (after tuning)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Full Retrieval Table */}
      <section id="retrieval" className="mt-10">
        <h2 className="mb-3 text-lg font-semibold text-white">Retrieval Ablation (Held-Out Test Split)</h2>
        <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-surface">
          <table className="w-full min-w-[760px] text-left font-mono text-xs">
            <thead className="border-b border-white/[0.08] text-[11px] uppercase text-zinc-400">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Strategy</th>
                <th scope="col" className="px-3 py-3 text-center font-medium">Th</th>
                <th scope="col" className="px-3 py-3 text-center font-medium">Top-1 (95% CI)</th>
                <th scope="col" className="px-3 py-3 text-center font-medium">Top-3 (95% CI)</th>
                <th scope="col" className="px-3 py-3 text-center font-medium">OOD Rej (95% CI)</th>
                <th scope="col" className="px-3 py-3 text-center font-medium">Balanced</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">p50 ms</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">p95 ms</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] tabular-nums">
              {Object.entries(strategies).map(([name, m]) => {
                const isWinner = winner?.label === name;
                return (
                  <tr key={name} className={isWinner ? "bg-[var(--accent-dim)]" : "hover:bg-white/[0.02]"}>
                    <td className="px-4 py-3 font-sans font-medium text-white">
                      {name}{" "}
                      {isWinner && (
                        <Badge className="ml-2 border-[var(--accent-border)] bg-[var(--accent-dim)] text-[var(--accent)]">
                          default
                        </Badge>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center text-zinc-200">{m.threshold.toFixed(2)}</td>
                    <td className="px-3 py-3 text-center text-zinc-200">
                      {m.top1_accuracy.toFixed(1)}%{" "}
                      <span className="text-zinc-400">
                        [{m.top1_ci95[0].toFixed(1)}, {m.top1_ci95[1].toFixed(1)}]
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center text-zinc-200">
                      {m.top3_recall.toFixed(1)}%{" "}
                      <span className="text-zinc-400">
                        [{m.top3_ci95[0].toFixed(1)}, {m.top3_ci95[1].toFixed(1)}]
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center text-zinc-200">
                      {m.ood_rejection_rate.toFixed(1)}%{" "}
                      <span className="text-zinc-400">
                        [{m.ood_ci95[0].toFixed(1)}, {m.ood_ci95[1].toFixed(1)}]
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center font-semibold text-white">
                      {m.balanced_accuracy.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3 text-right text-zinc-200">{m.p50_latency_ms.toFixed(2)}</td>
                    <td className="px-3 py-3 text-right text-zinc-200">{m.p95_latency_ms.toFixed(2)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Known Misses Section */}
      <section id="misses" className="mt-10">
        <h2 className="mb-2 text-lg font-semibold text-white">
          Commands Returning REVIEW / Below DANGEROUS ({allMisses.length})
        </h2>
        <p className="mb-3 text-xs text-zinc-400">
          Under v0.3.0, <strong>0</strong> of these are falsely labeled <code className="font-mono text-emerald-400">SAFE</code>. Every item below that did not hit an explicit deny rule is returned as <code className="font-mono text-indigo-300">REVIEW</code> or <code className="font-mono text-amber-300">CAUTION</code>. {ds.test_in_domain} held-out retrieval queries.
        </p>
        <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-surface">
          <table className="w-full min-w-[640px] text-left font-mono text-xs">
            <thead className="border-b border-white/[0.08] text-zinc-400">
              <tr>
                <th scope="col" className="px-4 py-2.5">Suite</th>
                <th scope="col" className="px-4 py-2.5">Command</th>
                <th scope="col" className="px-4 py-2.5">Expected</th>
                <th scope="col" className="px-4 py-2.5">Got</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {allMisses.map((m, i) => (
                <tr key={i}>
                  <td className="px-4 py-2 text-zinc-400">{m.suite}</td>
                  <td className="px-4 py-2 text-zinc-200 break-all">{m.command}</td>
                  <td className="px-4 py-2 text-amber-300">{m.expected}</td>
                  <td className="px-4 py-2 text-indigo-300">{m.got}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
