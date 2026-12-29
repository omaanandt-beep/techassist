"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Terminal,
  Activity,
  FileWarning,
  Cpu,
  MessageSquare,
  FileText,
  BarChart3,
  BookOpen,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

const STUDIO_ITEMS = [
  { href: "/app/command/", label: "Command Studio", short: "Command", icon: Terminal },
  { href: "/app/scan/", label: "System Scan", short: "Scan", icon: Activity },
  { href: "/app/decode/", label: "Error Decoder", short: "Decode", icon: FileWarning },
  { href: "/app/dump/", label: "Crash Dump", short: "Dump", icon: Cpu },
  { href: "/app/ask/", label: "Knowledge Base", short: "Ask KB", icon: MessageSquare },
  { href: "/app/reports/", label: "Reports", short: "Reports", icon: FileText },
];

const SECONDARY_ITEMS = [
  { href: "/benchmarks/", label: "Benchmarks", icon: BarChart3 },
  { href: "/docs/", label: "Docs & MCP", icon: BookOpen },
  { href: "/security/", label: "Security", icon: ShieldCheck },
];

export function StudioSidebar() {
  const pathname = usePathname() || "";

  return (
    <>
      {/* Mobile / tablet compact pill strip */}
      <nav
        aria-label="Studio tools"
        className="flex gap-1.5 overflow-x-auto border-b border-hairline pb-3 md:hidden"
      >
        {STUDIO_ITEMS.map(({ href, short, icon: Icon }) => {
          const active = pathname.startsWith(href.replace(/\/$/, ""));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors",
                active
                  ? "border-accent-border bg-accent-soft text-accent-text"
                  : "border-hairline bg-surface text-ink-secondary hover:bg-elevated hover:text-ink"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {short}
            </Link>
          );
        })}
      </nav>

      {/* Desktop Linear-style left sidebar */}
      <aside className="hidden w-56 shrink-0 md:block" aria-label="Studio workspace navigation">
        <div className="sticky top-20 space-y-5 rounded-xl border border-hairline bg-surface/80 p-3 shadow-[var(--shadow-card)] backdrop-blur-sm">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg border border-hairline bg-elevated/60 px-2.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:border-hairline-strong hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>

          <div>
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                Workspace
              </span>
              <span
                className="inline-flex items-center gap-1 font-mono text-[10px] text-accent-text"
                title="Shared JSON rules execute locally in your browser; backend optional"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                Browser rules
              </span>
            </div>
            <div className="space-y-0.5">
              {STUDIO_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = pathname.startsWith(href.replace(/\/$/, ""));
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-accent-soft text-ink shadow-[inset_2px_0_0_var(--accent)]"
                        : "text-ink-secondary hover:bg-elevated hover:text-ink"
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4 shrink-0", active ? "text-accent-text" : "text-ink-muted")}
                      aria-hidden="true"
                    />
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="border-t border-hairline pt-4">
            <div className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
              Resources
            </div>
            <div className="space-y-0.5">
              {SECONDARY_ITEMS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
