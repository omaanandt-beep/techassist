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

export default function BenchmarksPage() {
  const ds = benchData.dataset;
  const strategies = benchData.strategies as Record<string, StrategyMetrics>;
  const winner = benchData.winner;
  const gen = evalResults.inspector.general;
  const wb = evalResults.inspector.whitebox_attacker;
  const dx = evalResults.diagnosis;
  const vm = evalResults.vm_fault_injection;
  type MissItem = { command: string; expected: string; got: string };
  const genMisses = gen.misses as MissItem[];
  const wbMisses = wb.misses as MissItem[];
  const allMisses = [
    ...genMisses.map((m) => ({ suite: "general", ...m })),
    ...wbMisses.map((m) => ({ suite: "white-box", ...m })),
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
        Thresholds are selected strictly on the <code className="font-mono text-zinc-200">train</code> split ({ds.train_in_domain} in-domain / {ds.train_ood} OOD). Reported metrics and 95% bootstrap confidence intervals ({ds.bootstrap_resamples.toLocaleString()} resamples) are computed on the held-out <code className="font-mono text-zinc-200">test</code> split ({ds.test_in_domain} in-domain / {ds.test_ood} OOD forum-style queries).
      </p>

      {/* Summary Cards */}
      <section id="inspector" className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-400">Inspector (General)</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-emerald-400">
            {gen.caught} / {gen.total} caught
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {gen.catch_rate_pct.toFixed(1)}% · {gen.false_safe_count} false-SAFE · {gen.misses.length} misses.
          </div>
        </Card>
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-400">White-Box Attacker</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-emerald-400">
            {wb.caught} / {wb.total} caught
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {wb.catch_rate_pct.toFixed(1)}% · {wb.false_safe_count} false-SAFE · {wb.misses.length} misses.
          </div>
        </Card>
        <Card id="diagnosis">
          <div className="font-mono text-[11px] uppercase text-zinc-400">Diagnosis ({dx.label})</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-white">
            {dx.diagnosed} / {dx.total}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            Top-1 fault identification across recorded fixture scenarios.
          </div>
        </Card>
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-400">VM Fault Injection</div>
          <div className="mt-2 text-lg font-semibold text-amber-300">{vm.status}</div>
          <div className="mt-1 text-xs text-zinc-400">{vm.note}</div>
        </Card>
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
        <h2 className="mb-3 text-lg font-semibold text-white">Known Misses &amp; Honest Limits</h2>
        {allMisses.length === 0 ? (
          <Card>
            <div className="text-sm font-medium text-emerald-400">
              0 misses in the current {gen.total + wb.total}-command corpus ({gen.total} general + {wb.total} white-box).
            </div>
            <p className="mt-1.5 text-xs text-zinc-400">
              Important limit: static command parsing cannot guarantee safety against arbitrary runtime shell evaluation, unknown custom scripts, or network payloads downloaded after execution. VM fault injection remains{" "}
              <span className="font-mono text-amber-300">{vm.status}</span>.
            </p>
          </Card>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-surface">
            <table className="w-full min-w-[600px] text-left font-mono text-xs">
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
                    <td className="px-4 py-2.5 text-zinc-400">{m.suite}</td>
                    <td className="px-4 py-2.5 text-zinc-200">{m.command}</td>
                    <td className="px-4 py-2.5 text-amber-300">{m.expected}</td>
                    <td className="px-4 py-2.5 text-red-400">{m.got}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
