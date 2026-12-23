import Link from "next/link";
import {
  ArrowRight,
  Activity,
  ShieldCheck,
  Terminal,
  FileSearch,
  Lock,
  Layers,
  GitBranch,
  RotateCcw,
  Check,
  Minus,
} from "lucide-react";
import { CommandCheck } from "@/components/command-check";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import benchData from "@/lib/generated/benchmark_results.json";
import kbStats from "@/lib/generated/kb_stats.json";

const SCENARIOS = [
  {
    tag: "BSOD / Crash",
    title: "Random blue screen mid-work",
    detail: "Collect read-only Event ID 1001 records, build a 10-minute pre-crash timeline, and parse the minidump bugcheck code + module list.",
    href: "/app/scan/",
  },
  {
    tag: "Paste Risk",
    title: "Unverified forum snippet",
    detail: "Inspect obfuscated PowerShell or POSIX commands token by token before pasting — catches split flags, backticks, and unparseable quotes.",
    href: "/app/command/",
  },
  {
    tag: "Stack Trace",
    title: "Cryptic dev or Windows error",
    detail: "Paste BSOD codes, Python tracebacks, Git errors, Docker failures, or DNS messages for deterministic ranked diagnoses with evidence.",
    href: "/app/decode/",
  },
];

const STEPS = [
  {
    num: "01",
    icon: Activity,
    title: "Collect",
    desc: "Strictly read-only Windows collectors gather BugChecks, ipconfig, DNS, disk/SMART, battery health, and recent drivers/updates.",
  },
  {
    num: "02",
    icon: Layers,
    title: "Rank",
    desc: "42 YAML-backed error signatures + hybrid ONNX retrieval score root causes with confidence, evidence, and held-out test metrics.",
  },
  {
    num: "03",
    icon: RotateCcw,
    title: "Fix with undo",
    desc: "Generates dry-run-default PowerShell/Bash fix bundles with rollback scripts and SHA-256 receipts — never auto-executed.",
  },
];

const FEATURES = [
  { icon: Terminal, title: "Token-based Command Inspector", desc: "Shared JSON rules across Python & TypeScript. Unparseable input always returns CAUTION, never SAFE." },
  { icon: ShieldCheck, title: "Paste-Guard & Blast Radius", desc: "Splits multi-command blobs into per-line verdicts with safer alternatives and read-only glob file estimates." },
  { icon: FileSearch, title: "Crash Time Machine", desc: "Correlates the 10 minutes before a BugCheck and reads minimal MDMP / PAGEDU64 headers." },
  { icon: Lock, title: "Secret-Redacted Exports", desc: "Strips API keys, tokens, JWTs, emails, and user paths before generating Markdown or HTML reports." },
  { icon: GitBranch, title: "Guided Decision Wizards", desc: "YAML-schema-validated branching trees for Wi-Fi outages, 100% disk usage, power issues, and BSODs." },
  { icon: Layers, title: "Hybrid + ONNX Retrieval", desc: "Combines word/char TF-IDF with quantized BAAI/bge-small-en-v1.5 embeddings over 150 verified FAQs." },
];

const COMPARISON = [
  { cap: "Catches destructive/obfuscated shell & PowerShell commands", ta: "yes", sc: "partial", es: "no", gpt: "partial" },
  { cap: "Works locally with zero cloud LLM APIs", ta: "yes", sc: "yes", es: "no", gpt: "no" },
  { cap: "Windows BSOD / Event Log + minidump timeline", ta: "yes", sc: "no", es: "no", gpt: "no" },
  { cap: "Dry-run fix script + rollback + SHA-256 receipt", ta: "yes", sc: "no", es: "no", gpt: "no" },
  { cap: "Deep POSIX shell static analysis & lint rules", ta: "partial", sc: "yes", es: "no", gpt: "partial" },
  { cap: "Free-form synthesis for novel, unindexed topics", ta: "no", sc: "no", es: "no", gpt: "yes" },
];

const FAQS = [
  {
    q: "Does TechAssist ever execute fix scripts automatically?",
    a: "No. Collectors are strictly read-only, and Fix Script Generator only outputs text bundles with dry-run enabled by default ($DryRun = -not $Execute / DRY_RUN=1), a rollback script, and a SHA-256 receipt.",
  },
  {
    q: "Is the website really running offline?",
    a: "The hero Command Check and static pages run 100% client-side in your browser using the shared rules JSON. Full collectors, retrieval, and timeline endpoints run on your own machine at 127.0.0.1:8000 via `techassist serve`.",
  },
  {
    q: "Why did you include an ONNX dense retriever alongside TF-IDF?",
    a: "On a 280-query realistic forum-style ablation (held-out test split with bootstrap 95% CIs), adding quantized bge-small-en-v1.5 raised balanced accuracy from 75.2% (hybrid TF-IDF) to 87.0% — so we made the measured winner the default.",
  },
  {
    q: "How do Python and TypeScript command rules stay in sync?",
    a: "Both `core/inspector.py` and `web/lib/inspector.ts` consume the same shared `rules/inspector_rules.json` file (aliases, flags, risk ordering, explanations, and safer alternatives).",
  },
];

function Mark({ v }: { v: string }) {
  if (v === "yes") return <Check className="mx-auto h-4 w-4 text-emerald-400" />;
  if (v === "partial") return <span className="font-mono text-[11px] text-amber-400">partial</span>;
  return <Minus className="mx-auto h-4 w-4 text-zinc-700" />;
}

export default function HomePage() {
  const winner = (benchData as { winner?: { label?: string; balanced_accuracy?: number } }).winner;
  const strategies = (benchData as {
    strategies: Record<string, { top1_accuracy: number; top3_recall: number; ood_rejection_rate: number; balanced_accuracy: number; p50_latency_ms: number }>;
  }).strategies;
  const winnerMetrics = winner?.label ? strategies[winner.label] : undefined;

  return (
    <div className="clinic-grid">
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-16">
        <div className="grid items-start gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <Badge className="mb-4">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              local-first · read-only collectors · 127.0.0.1
            </Badge>
            <h1 className="text-balance text-3xl font-semibold tracking-tight text-white sm:text-5xl sm:leading-[1.08]">
              Terminal meets clinic for IT diagnostics.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400 sm:text-base">
              Inspect risky shell and PowerShell commands token by token, decode Windows BSODs and developer errors deterministically, and generate dry-run fix bundles with rollback — zero cloud LLM APIs.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/app/scan/">
                <Button size="lg">
                  Open Diagnostic Suite
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/benchmarks/">
                <Button variant="outline" size="lg">
                  View Benchmarks
                </Button>
              </Link>
            </div>
            <div className="mt-7 grid grid-cols-3 gap-3 border-t border-white/[0.08] pt-5 font-mono text-xs">
              <div>
                <div className="tabular-nums text-lg font-semibold text-white">68/68</div>
                <div className="text-[11px] text-zinc-500">evasions caught</div>
              </div>
              <div>
                <div className="tabular-nums text-lg font-semibold text-white">
                  {winnerMetrics ? `${winnerMetrics.balanced_accuracy}%` : "87.0%"}
                </div>
                <div className="text-[11px] text-zinc-500">balanced acc</div>
              </div>
              <div>
                <div className="tabular-nums text-lg font-semibold text-white">{kbStats.count}</div>
                <div className="text-[11px] text-zinc-500">verified FAQs</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <CommandCheck />
          </div>
        </div>
      </section>

      {/* Problem scenarios */}
      <section className="border-t border-white/[0.08] bg-surface/40 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 max-w-xl">
            <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">Problem scenarios</div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Built for moments where guessing is expensive.</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {SCENARIOS.map((s) => (
              <Link key={s.title} href={s.href} className="group">
                <Card className="h-full transition-colors group-hover:border-white/20 group-hover:bg-elevated/80">
                  <Badge className="mb-3">{s.tag}</Badge>
                  <h3 className="text-base font-medium text-white">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.detail}</p>
                  <div className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-zinc-300 group-hover:text-white">
                    Try workflow <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-white/[0.08] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">How it works</div>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Collect → Rank → Fix with undo</h2>
            </div>
            <p className="max-w-sm text-xs text-zinc-500">Every stage is auditable, local-only, and strictly separates read-only inspection from generated remediation.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {STEPS.map((st) => {
              const Icon = st.icon;
              return (
                <Card key={st.num}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-zinc-500">{st.num}</span>
                    <Icon className="h-4 w-4 text-zinc-400" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-white">{st.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{st.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-white/[0.08] bg-surface/40 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8">
            <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">Capabilities</div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Focused tools, no bloat.</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Card key={f.title}>
                  <Icon className="h-4 w-4 text-zinc-400" />
                  <h3 className="mt-3 text-sm font-semibold text-white">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{f.desc}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* Proof */}
      <section className="border-t border-white/[0.08] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">Measured proof</div>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Real held-out evaluations, not hand-picked demos.</h2>
            </div>
            <Link href="/benchmarks/" className="font-mono text-xs text-zinc-300 hover:text-white">
              Full ablation table →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <div className="font-mono text-[11px] text-zinc-500">Pytest Suite</div>
              <div className="mt-2 tabular-nums text-2xl font-semibold text-white">67 / 67</div>
              <div className="mt-1 text-xs text-zinc-500">All unit & API tests passing</div>
            </Card>
            <Card>
              <div className="font-mono text-[11px] text-zinc-500">Inspector Evasions</div>
              <div className="mt-2 tabular-nums text-2xl font-semibold text-emerald-400">68 / 68</div>
              <div className="mt-1 text-xs text-zinc-500">95.6% exact · 0 misses</div>
            </Card>
            <Card>
              <div className="font-mono text-[11px] text-zinc-500">Top-3 Recall (test)</div>
              <div className="mt-2 tabular-nums text-2xl font-semibold text-white">
                {winnerMetrics ? `${winnerMetrics.top3_recall}%` : "97.5%"}
              </div>
              <div className="mt-1 text-xs text-zinc-500">163 held-out forum queries</div>
            </Card>
            <Card>
              <div className="font-mono text-[11px] text-zinc-500">OOD Rejection (test)</div>
              <div className="mt-2 tabular-nums text-2xl font-semibold text-white">
                {winnerMetrics ? `${winnerMetrics.ood_rejection_rate}%` : "90.6%"}
              </div>
              <div className="mt-1 text-xs text-zinc-500">32 held-out hard negatives</div>
            </Card>
          </div>
        </div>
      </section>

      {/* Fair comparison */}
      <section className="border-t border-white/[0.08] bg-surface/40 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8">
            <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">Fair comparison</div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Different tools solve different problems.</h2>
          </div>
          <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-canvas">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-white/[0.08] font-mono text-[11px] uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Capability</th>
                  <th className="px-4 py-3 text-center font-medium text-white">TechAssist</th>
                  <th className="px-4 py-3 text-center font-medium">ShellCheck</th>
                  <th className="px-4 py-3 text-center font-medium">explainshell</th>
                  <th className="px-4 py-3 text-center font-medium">ChatGPT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {COMPARISON.map((row) => (
                  <tr key={row.cap} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 text-zinc-300">{row.cap}</td>
                    <td className="px-4 py-3 text-center"><Mark v={row.ta} /></td>
                    <td className="px-4 py-3 text-center"><Mark v={row.sc} /></td>
                    <td className="px-4 py-3 text-center"><Mark v={row.es} /></td>
                    <td className="px-4 py-3 text-center"><Mark v={row.gpt} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Install */}
      <section className="border-t border-white/[0.08] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">Install & serve</div>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Run the full stack on 127.0.0.1</h2>
              <p className="mt-2 text-sm text-zinc-400">
                `techassist serve` serves this static Next.js build alongside the localhost-only FastAPI diagnostic endpoints.
              </p>
            </div>
            <div className="lg:col-span-7">
              <div className="rounded-xl border border-white/[0.08] bg-surface p-4 font-mono text-xs leading-7 text-zinc-300">
                <div><span className="select-none text-zinc-600">$ </span>pip install -e &quot;.[dense,api]&quot;</div>
                <div><span className="select-none text-zinc-600">$ </span>techassist serve</div>
                <div><span className="select-none text-zinc-600">$ </span>techassist inspect &quot;rm -r -f ./build&quot;</div>
                <div><span className="select-none text-zinc-600">$ </span>techassist decode &quot;MEMORY_MANAGEMENT 0x0000001A&quot;</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-white/[0.08] bg-surface/40 py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="mb-8 text-center">
            <div className="font-mono text-[11px] uppercase tracking-widest text-zinc-500">FAQ</div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Common questions</h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((item) => (
              <Card key={item.q}>
                <h3 className="text-sm font-semibold text-white">{item.q}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{item.a}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
