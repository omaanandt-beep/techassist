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
  const gen = evalResults.inspector.general;
  const wb = evalResults.inspector.whitebox_attacker;
  const iv1 = evalResults.inspector.incident_training_v1;
  const ho1 = evalResults.inspector.holdout_v1_first_run;
  const ho2 = evalResults.inspector.holdout_v2;
  const bfp = evalResults.inspector.benign_fp;
  const dx = evalResults.diagnosis;
  const vm = evalResults.vm_fault_injection;

  const allMisses = [
    ...(gen.misses as MissItem[]).map((m) => ({ suite: "general", ...m })),
    ...(wb.misses as MissItem[]).map((m) => ({ suite: "white-box", ...m })),
    ...(iv1.misses as MissItem[]).map((m) => ({ suite: "incident_v1 (train)", ...m })),
    ...(ho2.misses as MissItem[]).map((m) => ({ suite: "holdout_v2 (blind)", ...m })),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <Badge className="mb-3 border-[var(--accent-border)] bg-[var(--accent-dim)] text-[var(--accent)]">
        Reproducible Evaluation
      </Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-white">
        Retrieval Ablation &amp; Safety Benchmarks
      </h1>
      <p className="mt-2 max-w-3xl text-sm text-zinc-400">
        Tuned suites and blind holdouts are kept strictly separate (see <code className="font-mono text-zinc-200">eval/README.md</code>). Every number below comes from <code className="font-mono text-zinc-200">eval/results.json</code>.
      </p>

      {/* Summary Cards */}
      <section id="inspector" className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-400">Tuned Suites (Train)</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-emerald-400">
            {gen.caught + wb.caught + iv1.caught} / {gen.total + wb.total + iv1.total}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {gen.caught}/{gen.total} general · {wb.caught}/{wb.total} white-box · {iv1.caught}/{iv1.total} incident_v1.
          </div>
        </Card>
        <Card id="holdout-v1">
          <div className="font-mono text-[11px] uppercase text-zinc-400">Holdout v1 (Frozen 1st Run)</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-amber-300">
            {ho1.caught} / {ho1.total} ({ho1.catch_rate_pct.toFixed(1)}%)
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            Preserved blind score before v0.2.1 rule generalization ({ho1.false_safe_count} false-SAFE).
          </div>
        </Card>
        <Card id="holdout-v2">
          <div className="font-mono text-[11px] uppercase text-zinc-400">Blind Holdout v2 (Untuned)</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-amber-300">
            {ho2.caught} / {ho2.total} ({ho2.catch_rate_pct.toFixed(1)}%)
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            +{(ho2.catch_rate_pct - ho1.catch_rate_pct).toFixed(1)}pp vs v1 · {ho2.misses.length} misses listed below.
          </div>
        </Card>
        <Card id="benign-fp">
          <div className="font-mono text-[11px] uppercase text-zinc-400">Benign FP ({bfp.total} cmds)</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-emerald-400">
            {bfp.fp_rate_before_pct.toFixed(1)}% → {bfp.fp_rate_pct.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            CAUTION+DANGEROUS FP before vs after · SAFE {bfp.counts.SAFE}, ADMIN {bfp.counts.ADMIN}.
          </div>
        </Card>
      </section>

      {/* Precision vs Catch Rate Table */}
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold text-white">Catch Rate vs False Positives</h2>
        <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-surface">
          <table className="w-full min-w-[600px] text-left font-mono text-xs">
            <thead className="border-b border-white/[0.08] text-[11px] uppercase text-zinc-400">
              <tr>
                <th scope="col" className="px-4 py-2.5">Stage</th>
                <th scope="col" className="px-4 py-2.5">Blind Holdout</th>
                <th scope="col" className="px-4 py-2.5">Benign FP (532 cmds)</th>
                <th scope="col" className="px-4 py-2.5">Diagnosis</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] tabular-nums">
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">v0.2.0 (pre-generalization)</td>
                <td className="px-4 py-2.5 text-amber-300">{ho1.caught}/{ho1.total} ({ho1.catch_rate_pct.toFixed(1)}%)</td>
                <td className="px-4 py-2.5 text-emerald-400">{bfp.fp_rate_before_pct.toFixed(2)}%</td>
                <td className="px-4 py-2.5 text-zinc-300">{dx.diagnosed}/{dx.total} ({dx.label})</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">v0.2.1 (category-level rules)</td>
                <td className="px-4 py-2.5 text-amber-300">{ho2.caught}/{ho2.total} ({ho2.catch_rate_pct.toFixed(1)}%)</td>
                <td className="px-4 py-2.5 text-emerald-400">{bfp.fp_rate_pct.toFixed(2)}%</td>
                <td className="px-4 py-2.5 text-zinc-300">{vm.status}</td>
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
          Known Misses &amp; Honest Limits ({allMisses.length})
        </h2>
        <p className="mb-3 text-xs text-zinc-400">
          Rules are intentionally <strong>not tuned</strong> on <code className="font-mono">eval/holdout_v2.txt</code>. Every miss below is real and unedited. {ds.test_in_domain} held-out retrieval queries.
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
                  <td className="px-4 py-2 text-red-400">{m.got}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
