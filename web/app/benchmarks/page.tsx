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

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <Badge className="mb-3">Reproducible Evaluation</Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-white">Retrieval Ablation & Safety Benchmarks</h1>
      <p className="mt-2 max-w-3xl text-sm text-zinc-400">
        Thresholds are selected strictly on the <span className="font-mono text-zinc-200">train</span> split ({ds.train_in_domain} in-domain / {ds.train_ood} OOD). Reported metrics and 95% bootstrap confidence intervals ({ds.bootstrap_resamples.toLocaleString()} resamples) are computed strictly on the held-out <span className="font-mono text-zinc-200">test</span> split ({ds.test_in_domain} in-domain / {ds.test_ood} OOD forum-style queries).
      </p>

      <div className="mt-8 overflow-x-auto rounded-xl border border-white/[0.08] bg-surface">
        <table className="w-full min-w-[760px] text-left font-mono text-xs">
          <thead className="border-b border-white/[0.08] text-[11px] uppercase text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Strategy</th>
              <th className="px-3 py-3 text-center font-medium">Th</th>
              <th className="px-3 py-3 text-center font-medium">Top-1 (95% CI)</th>
              <th className="px-3 py-3 text-center font-medium">Top-3 (95% CI)</th>
              <th className="px-3 py-3 text-center font-medium">OOD Rej (95% CI)</th>
              <th className="px-3 py-3 text-center font-medium">Balanced</th>
              <th className="px-3 py-3 text-right font-medium">p50 ms</th>
              <th className="px-3 py-3 text-right font-medium">p95 ms</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.06] tabular-nums">
            {Object.entries(strategies).map(([name, m]) => {
              const isWinner = winner?.label === name;
              return (
                <tr key={name} className={isWinner ? "bg-emerald-500/[0.05]" : "hover:bg-white/[0.02]"}>
                  <td className="px-4 py-3 font-sans font-medium text-white">
                    {name}{" "}
                    {isWinner && (
                      <Badge className="ml-2 border-emerald-500/30 bg-emerald-500/10 text-emerald-400">default</Badge>
                    )}
                  </td>
                  <td className="px-3 py-3 text-center text-zinc-300">{m.threshold.toFixed(2)}</td>
                  <td className="px-3 py-3 text-center text-zinc-200">
                    {m.top1_accuracy.toFixed(1)}% <span className="text-zinc-500">[{m.top1_ci95[0].toFixed(1)}, {m.top1_ci95[1].toFixed(1)}]</span>
                  </td>
                  <td className="px-3 py-3 text-center text-zinc-200">
                    {m.top3_recall.toFixed(1)}% <span className="text-zinc-500">[{m.top3_ci95[0].toFixed(1)}, {m.top3_ci95[1].toFixed(1)}]</span>
                  </td>
                  <td className="px-3 py-3 text-center text-zinc-200">
                    {m.ood_rejection_rate.toFixed(1)}% <span className="text-zinc-500">[{m.ood_ci95[0].toFixed(1)}, {m.ood_ci95[1].toFixed(1)}]</span>
                  </td>
                  <td className="px-3 py-3 text-center font-semibold text-white">{m.balanced_accuracy.toFixed(1)}%</td>
                  <td className="px-3 py-3 text-right text-zinc-300">{m.p50_latency_ms.toFixed(2)}</td>
                  <td className="px-3 py-3 text-right text-zinc-300">{m.p95_latency_ms.toFixed(2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-500">Adversarial Inspector (General)</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-emerald-400">
            {gen.caught} / {gen.total} caught
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {gen.catch_rate_pct.toFixed(1)}% · {gen.false_safe_count} false-SAFE · {gen.misses.length} misses.
          </div>
        </Card>
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-500">White-Box Attacker Suite</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-emerald-400">
            {wb.caught} / {wb.total} caught
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {wb.catch_rate_pct.toFixed(1)}% · {wb.false_safe_count} false-SAFE · {wb.misses.length} misses.
          </div>
        </Card>
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-500">Diagnosis Suite ({dx.label})</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-white">
            {dx.diagnosed} / {dx.total}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            Top-1 fault identification across recorded fixture scenarios.
          </div>
        </Card>
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-500">VM Fault Injection</div>
          <div className="mt-2 text-lg font-semibold text-amber-300">{vm.status}</div>
          <div className="mt-1 text-xs text-zinc-400">{vm.note}</div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-500">Char N-gram Strength</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-white">93.8% OOD Rej</div>
          <div className="mt-1 text-xs text-zinc-400">Highest raw OOD rejection on test split, with lower Top-1 (53.4%) than hybrid+dense (83.4%).</div>
        </Card>
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-500">Lexical Hybrid Speed</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-white">5.79 ms p50</div>
          <div className="mt-1 text-xs text-zinc-400">Lowest median latency on CPU when dense ONNX embeddings are skipped.</div>
        </Card>
      </div>
    </div>
  );
}
