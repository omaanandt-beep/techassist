import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroChecker } from "@/components/hero-checker";
import { WhereItBites } from "@/components/where-it-bites";
import { AutoTabs } from "@/components/auto-tabs";
import { SimpleInstall } from "@/components/simple-install";
import evalResults from "@/lib/generated/eval_results.json";

const FAQS = [
  {
    q: "Does it run my command?",
    a: "No. It only reads the text you paste and never runs anything on your computer.",
  },
  {
    q: "Does my command leave my device?",
    a: "No. Checks run right inside your browser with no cloud server involved.",
  },
  {
    q: "What if it does not know a command?",
    a: "It says it is not sure and asks you to read it before running.",
  },
];

export default function HomePage() {
  const ins = evalResults.inspector;
  const v6 = ins.holdout_v6_first_run;
  const v9 = ins.holdout_v9_first_run;
  const ho1 = ins.holdout_v1_first_run;
  const ho5 = ins.holdout_v5_first_run;
  const bfp = ins.benign_fp;
  const coreTotal = ins.general.total + ins.whitebox_attacker.total;
  const coreCaught = ins.general.caught + ins.whitebox_attacker.caught;

  return (
    <div className="hero-spotlight min-w-0">
      {/* 1. HERO */}
      <section className="mx-auto max-w-3xl px-4 pb-10 pt-8 text-center sm:px-6 sm:pb-12 sm:pt-12">
        <h1 className="text-balance font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl">
          Is that command safe to run?
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-ink-secondary">
          Paste anything from ChatGPT, Stack Overflow or a README. Get a verdict in a second. Nothing leaves your device.
        </p>
        <div className="mt-6">
          <HeroChecker />
        </div>
      </section>

      {/* 2. WHERE IT BITES */}
      <section className="mx-auto max-w-4xl border-t border-hairline px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="mb-4 font-display text-2xl font-bold tracking-tight text-ink">
          Where it bites
        </h2>
        <WhereItBites />
      </section>

      {/* Teaser row to /play/ */}
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-hairline px-4 py-4 text-center text-sm text-ink-secondary sm:px-6">
        <span>Think you&apos;re faster than TechAssist?</span>
        <Link
          href="/play/"
          className="inline-flex min-h-[36px] items-center gap-1 font-semibold text-ink underline decoration-hairline-strong underline-offset-4 hover:decoration-ink"
        >
          Try the 6-second challenge <span aria-hidden="true">→</span>
        </Link>
      </div>

      {/* 3. MAKE IT AUTOMATIC */}
      <section className="mx-auto max-w-4xl border-t border-hairline px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="mb-4 font-display text-2xl font-bold tracking-tight text-ink">
          Make it automatic
        </h2>
        <AutoTabs />
      </section>

      {/* 4. HONEST NUMBERS */}
      <section className="mx-auto max-w-4xl border-t border-hairline px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="mb-4 font-display text-2xl font-bold tracking-tight text-ink">
          Honest numbers
        </h2>
        <div className="rounded-2xl border border-hairline bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
          <p className="text-base leading-relaxed text-ink">
            On commands it had never seen, it let {v9.false_safe_count} in {v9.total} dangerous ones through. Earlier it was {v6.false_safe_count} in {v6.total}. Every miss is public.
          </p>
          <div className="mt-3">
            <Link
              href="/benchmarks/#misses"
              className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent-text hover:underline"
            >
              See the misses
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <details className="engineers mt-3 border-t border-hairline pt-3 text-xs text-ink-secondary">
            <summary className="cursor-pointer select-none font-mono font-semibold hover:text-ink">
              For engineers: methodology &amp; set breakdown
            </summary>
            <div className="mt-2 space-y-1.5 font-mono leading-relaxed">
              <p>
                holdout_v6 first run (external blind, v0.3.4): {v6.false_safe_count}/{v6.total} false-SAFE ({v6.false_safe_rate_pct.toFixed(1)}%).
              </p>
              <p>
                holdout_v9 first run (external blind, v0.4.0): {v9.false_safe_count}/{v9.total} false-SAFE ({v9.false_safe_rate_pct.toFixed(1)}%, plus {v9.admin_only_count} ADMIN).
              </p>
              <p>
                holdout_v1 first run (blind, pre-v0.2.1): {ho1.caught}/{ho1.total} explicit, {ho1.false_safe_count} false-SAFE.
              </p>
              <p>
                holdout_v5 first run (blind, pre-v0.3.1): {ho5.flagged_as_not_safe}/{ho5.total} not-SAFE, {ho5.false_safe_count} false-SAFE.
              </p>
              <p>
                Core suite (after tuning): {coreCaught}/{coreTotal} caught · benign_fp ({bfp.total} cmds): {bfp.fp_rate_pct.toFixed(1)}% false positive.
              </p>
              <p>
                Full tables (including v6–v9 blind holdouts and known limitations) live on{" "}
                <Link href="/benchmarks/" className="underline hover:text-ink">
                  /benchmarks
                </Link>
                .
              </p>
            </div>
          </details>
        </div>
      </section>

      {/* 5. INSTALL + 3-QUESTION FAQ */}
      <section className="mx-auto max-w-4xl border-t border-hairline px-4 py-10 sm:px-6 sm:py-12">
        <h2 className="mb-4 font-display text-2xl font-bold tracking-tight text-ink">
          Install and quick answers
        </h2>
        <SimpleInstall />

        <div className="mt-6 divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-surface">
          {FAQS.map((item) => (
            <div key={item.q} className="p-4 sm:p-5">
              <h3 className="font-display text-base font-bold text-ink">{item.q}</h3>
              <p className="mt-1 text-sm text-ink-secondary">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
