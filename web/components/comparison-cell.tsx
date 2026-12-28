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
        className="inline-flex items-center gap-1 rounded-sm border border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--verdict-safe-text)]"
        aria-label={`${tool}: Yes — ${capability}`}
      >
        <span aria-hidden="true">✓</span> Yes
      </span>
    );
  }
  if (value === "partial") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-sm border border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--verdict-caution-text)]"
        aria-label={`${tool}: Partial — ${capability}`}
      >
        <span aria-hidden="true">◐</span> Partial
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-sm border border-hairline bg-elevated px-2.5 py-0.5 font-mono text-xs font-medium text-ink-muted"
      aria-label={`${tool}: No — ${capability}`}
    >
      <span aria-hidden="true">—</span> No
    </span>
  );
}
