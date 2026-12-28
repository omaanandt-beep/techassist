"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export interface MissRow {
  suite: string;
  command: string;
  expected: string;
  got: string;
}

const INITIAL_BATCH = 25;

export function MissesList({ misses }: { misses: MissRow[] }) {
  const [expanded, setExpanded] = useState(false);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);

  const shown = expanded ? misses.slice(0, visibleCount) : [];

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => {
          setExpanded((v) => !v);
          if (!expanded && visibleCount < INITIAL_BATCH) setVisibleCount(INITIAL_BATCH);
        }}
        aria-expanded={expanded}
        className="inline-flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg border-2 border-hairline-strong bg-surface px-4 py-3 text-left font-mono text-xs font-semibold text-ink shadow-[var(--shadow-card)] transition-colors hover:bg-elevated sm:w-auto sm:min-w-[340px]"
      >
        <span>
          {expanded ? "Hide" : "Show"} {misses.length} commands returning REVIEW / below DANGEROUS
        </span>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div className="mt-4 space-y-2.5">
          {/* Single responsive structure: stacked row on mobile, compact grid row on md+ */}
          <div className="hidden grid-cols-12 gap-3 rounded-t-md border border-hairline bg-elevated px-4 py-2 font-mono text-[11px] font-semibold uppercase text-ink-muted md:grid">
            <div className="col-span-3">Suite</div>
            <div className="col-span-6">Command</div>
            <div className="col-span-1 text-right">Exp</div>
            <div className="col-span-2 text-right">Got</div>
          </div>

          <ul className="divide-y divide-hairline overflow-hidden rounded-lg border border-hairline bg-surface shadow-[var(--shadow-card)] md:rounded-t-none">
            {shown.map((m, i) => (
              <li
                key={`${m.suite}-${i}`}
                className="grid grid-cols-1 gap-2 px-4 py-3 font-mono text-xs md:grid-cols-12 md:items-center md:gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 md:col-span-3 md:block">
                  <span className="text-[11px] font-semibold text-ink-muted">{m.suite}</span>
                  <div className="flex items-center gap-1.5 md:hidden">
                    <span className="rounded-sm bg-[var(--verdict-caution-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--verdict-caution-text)]">
                      exp: {m.expected}
                    </span>
                    <span className="rounded-sm bg-[var(--verdict-review-bg)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--verdict-review-text)]">
                      got: {m.got}
                    </span>
                  </div>
                </div>
                <code className="min-w-0 text-ink wrap-anywhere md:col-span-6">{m.command}</code>
                <div className="hidden text-right font-semibold text-[var(--verdict-caution-text)] md:col-span-1 md:block">
                  {m.expected}
                </div>
                <div className="hidden text-right font-semibold text-[var(--verdict-review-text)] md:col-span-2 md:block">
                  {m.got}
                </div>
              </li>
            ))}
          </ul>

          {visibleCount < misses.length && (
            <button
              type="button"
              onClick={() => setVisibleCount(misses.length)}
              className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-hairline-strong bg-elevated px-4 font-mono text-xs font-semibold text-ink hover:bg-accent hover:text-accent-ink"
            >
              Load remaining {misses.length - visibleCount} commands
            </button>
          )}
        </div>
      )}
    </div>
  );
}
