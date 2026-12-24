export function ComparisonCell({
  value,
  tool,
  capability,
}: {
  value: "yes" | "partial" | "no";
  tool: string;
  capability: string;
}) {
  if (value === "yes") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-sm border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-300"
        aria-label={`${tool}: Yes — ${capability}`}
      >
        <span aria-hidden="true">✓</span> Yes
      </span>
    );
  }
  if (value === "partial") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-sm border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-300"
        aria-label={`${tool}: Partial — ${capability}`}
      >
        <span aria-hidden="true">◐</span> Partial
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-sm border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[11px] text-zinc-400"
      aria-label={`${tool}: No — ${capability}`}
    >
      <span aria-hidden="true">—</span> No
    </span>
  );
}
