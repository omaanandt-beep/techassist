"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ChevronRight } from "lucide-react";

const LABELS: Record<string, string> = {
  app: "Studio",
  command: "Command Studio",
  scan: "System Scan",
  decode: "Error Decoder",
  dump: "Crash Dump",
  ask: "Knowledge Base",
  reports: "Redacted Reports",
  benchmarks: "Benchmarks",
  docs: "Docs & MCP",
  security: "Security",
};

export function RouteBreadcrumb() {
  const pathname = usePathname() || "/";
  if (pathname === "/" || pathname === "") return null;

  const segments = pathname.split("/").filter(Boolean);
  const crumbs = segments.map((seg, i) => {
    const href = `/${segments.slice(0, i + 1).join("/")}/`;
    const label = LABELS[seg] ?? seg.replace(/[_-]+/g, " ");
    return { href, label, isLast: i === segments.length - 1 };
  });

  return (
    <div className="border-b border-hairline/70 bg-surface/40 backdrop-blur-sm">
      <nav
        aria-label="Breadcrumb"
        className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 font-mono text-[11px] text-ink-muted sm:px-6"
      >
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 font-medium text-ink-secondary transition-colors hover:bg-elevated hover:text-accent-text"
        >
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          Home
        </Link>
        {crumbs.map((c) => (
          <span key={c.href} className="inline-flex shrink-0 items-center gap-1.5">
            <ChevronRight className="h-3 w-3 opacity-60" aria-hidden="true" />
            {c.isLast ? (
              <span className="px-1 font-semibold text-ink">{c.label}</span>
            ) : (
              <Link
                href={c.href === "/app/" ? "/app/command/" : c.href}
                className="rounded-md px-1.5 py-1 transition-colors hover:bg-elevated hover:text-ink"
              >
                {c.label}
              </Link>
            )}
          </span>
        ))}
      </nav>
    </div>
  );
}
