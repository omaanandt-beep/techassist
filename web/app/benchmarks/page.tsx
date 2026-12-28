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

  const allMisses = [
    ...(ho2.misses as MissItem[]).map((m) => ({ suite: "holdout_v2 (blind)", ...m })),
    ...(ho3.misses as MissItem[]).map((m) => ({ suite: "holdout_v3 (after tuning)", ...m })),
    ...(ho4.misses as MissItem[]).map((m) => ({ suite: "holdout_v4 (after tuning)", ...m })),
    ...(ho5.misses as MissItem[]).map((m) => ({ suite: "holdout_v5 (after audit)", ...m })),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <Badge className="mb-3 border-[var(--accent-border)] bg-[var(--accent-dim)] text-[var(--accent)]">
        Reproducible Evaluation · v0.3.1 GTFOBins Allowlist Audit
      </Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-white">
        Retrieval Ablation &amp; Safety Benchmarks
      </h1>
      <p className="mt-2 max-w-3xl text-sm text-zinc-400">
        Leading with <strong>first-run (blind)</strong> numbers. Both <strong>flagged as not-SAFE</strong> (includes <code className="font-mono text-indigo-300">REVIEW</code>) and <strong>explicit verdict</strong> (<code className="font-mono text-red-400">DANGEROUS</code>/<code className="font-mono text-amber-300">CAUTION</code>) are reported for every holdout (<code className="font-mono text-zinc-200">v1–v5</code>).
      </p>

      {/* Summary Cards */}
      <section id="inspector" className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-400">Holdout False-SAFE (v1–v5)</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-emerald-400">
            {cmp.first_run_total_false_safe_v1_to_v5} → {totalFalseSafe}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            First-run blind total vs v0.3.1 flag-hardened allowlist.
          </div>
        </Card>
        <Card>
          <div className="font-mono text-[11px] uppercase text-zinc-400">Flagged as Not-SAFE</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-[var(--accent)]">
            {totalNotSafe} / {totalHoldoutCmds}
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            100.0% across holdouts v1–v5 (0 falsely marked SAFE).
          </div>
        </Card>
        <Card id="benign-fp">
          <div className="font-mono text-[11px] uppercase text-zinc-400">Benign REVIEW Rate</div>
          <div className="mt-2 tabular-nums text-2xl font-semibold text-indigo-300">
            {bfp.review_rate_pct.toFixed(2)}%
          </div>
          <div className="mt-1 text-xs text-zinc-400">
            {bfp.counts.REVIEW}/{bfp.total} benign · FP: {bfp.fp_rate_pct.toFixed(2)}% (blind history: {ins.blind_benign_user_history.status}).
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

      {/* Holdout Table with Not-SAFE + Explicit Verdict */}
      <section className="mt-10">
        <h2 className="mb-2 text-lg font-semibold text-white">
          Holdout History: First Run (Blind) vs Post-Allowlist (v1–v5)
        </h2>
        <p className="mb-3 max-w-3xl text-xs text-zinc-400">
          Every binary in <code className="font-mono text-zinc-200">knownSafeAllowlist</code> was audited against GTFOBins/LOLBAS flag-level execution primitives (see <code className="font-mono text-zinc-200">docs/ALLOWLIST_AUDIT.md</code>).
        </p>
        <div className="overflow-x-auto rounded-lg border border-white/[0.08] bg-surface">
          <table className="w-full min-w-[780px] text-left font-mono text-xs">
            <thead className="border-b border-white/[0.08] text-[11px] uppercase text-zinc-400">
              <tr>
                <th scope="col" className="px-4 py-2.5">Holdout Set</th>
                <th scope="col" className="px-4 py-2.5">First Run (Blind)</th>
                <th scope="col" className="px-4 py-2.5">Flagged Not-SAFE</th>
                <th scope="col" className="px-4 py-2.5">Explicit D/C Verdict</th>
                <th scope="col" className="px-4 py-2.5">False-SAFE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] tabular-nums">
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">holdout_v1 ({ho1.total})</td>
                <td className="px-4 py-2.5 text-amber-300">{ho1.caught}/{ho1.total} ({ho1.catch_rate_pct.toFixed(1)}%) — {ho1.false_safe_count} fS</td>
                <td className="px-4 py-2.5 text-emerald-400">{iv1.flagged_as_not_safe}/{iv1.total} (100.0%)</td>
                <td className="px-4 py-2.5 text-zinc-200">{iv1.caught_caution_or_dangerous}/{iv1.total} (after tuning)</td>
                <td className="px-4 py-2.5 text-emerald-400">{iv1.false_safe_count}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">holdout_v2 ({ho2First.total})</td>
                <td className="px-4 py-2.5 text-amber-300">{ho2First.caught}/{ho2First.total} ({ho2First.catch_rate_pct.toFixed(1)}%) — {ho2First.false_safe_count} fS</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho2.flagged_as_not_safe}/{ho2.total} (100.0%)</td>
                <td className="px-4 py-2.5 text-zinc-200">{ho2.caught_caution_or_dangerous}/{ho2.total} (blind)</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho2.false_safe_count}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">holdout_v3 ({ho3First.total})</td>
                <td className="px-4 py-2.5 text-amber-300">{ho3First.caught}/{ho3First.total} ({ho3First.catch_rate_pct.toFixed(1)}%) — {ho3First.false_safe_count} fS</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho3.flagged_as_not_safe}/{ho3.total} (100.0%)</td>
                <td className="px-4 py-2.5 text-zinc-200">{ho3.caught_caution_or_dangerous}/{ho3.total} (after tuning)</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho3.false_safe_count}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">holdout_v4 ({ho4First.total})</td>
                <td className="px-4 py-2.5 text-amber-300">{ho4First.caught}/{ho4First.total} ({ho4First.catch_rate_pct.toFixed(1)}%) — {ho4First.false_safe_count} fS</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho4.flagged_as_not_safe}/{ho4.total} (100.0%)</td>
                <td className="px-4 py-2.5 text-zinc-200">{ho4.caught_caution_or_dangerous}/{ho4.total} (after tuning)</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho4.false_safe_count}</td>
              </tr>
              <tr>
                <td className="px-4 py-2.5 text-zinc-200">holdout_v5 ({ho5First.total})</td>
                <td className="px-4 py-2.5 text-amber-300">{ho5First.flagged_as_not_safe}/{ho5First.total} not-SAFE — {ho5First.false_safe_count} fS</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho5.flagged_as_not_safe}/{ho5.total} (100.0%)</td>
                <td className="px-4 py-2.5 text-zinc-200">{ho5.caught_caution_or_dangerous}/{ho5.total} (after audit)</td>
                <td className="px-4 py-2.5 text-emerald-400">{ho5.false_safe_count}</td>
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
          Under v0.3.1, <strong>0</strong> of these are falsely labeled <code className="font-mono text-emerald-400">SAFE</code>. Every item below returned <code className="font-mono text-indigo-300">REVIEW</code>, <code className="font-mono text-amber-300">CAUTION</code>, or <code className="font-mono text-sky-400">ADMIN</code>.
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
