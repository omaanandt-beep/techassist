"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import { WifiOff, Menu, X } from "lucide-react";
import { useState } from "react";

const NAV_LINKS = [
  { href: "/app/command/", label: "Command" },
  { href: "/app/scan/", label: "Scan" },
  { href: "/app/decode/", label: "Decode" },
  { href: "/app/dump/", label: "Dump" },
  { href: "/app/ask/", label: "Ask" },
  { href: "/app/reports/", label: "Reports" },
  { href: "/benchmarks/", label: "Benchmarks" },
  { href: "/security/", label: "Security" },
  { href: "/docs/", label: "Docs" },
];

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const insideApp = pathname.startsWith("/app/");

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="rounded-md py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            aria-label="TechAssist home"
          >
            <BrandLogo size={24} />
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href.replace(/\/$/, "")));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-white/[0.08] text-white"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {insideApp ? (
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/[0.08] px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-300"
              title="Runs locally in your browser or on 127.0.0.1 — zero cloud LLM calls"
            >
              <WifiOff className="h-3 w-3" aria-hidden="true" />
              Offline / Local
            </span>
          ) : (
            <Link
              href="/app/command/"
              className="hidden rounded-md border border-[var(--accent-border)] bg-[var(--accent-dim)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] transition-colors hover:bg-[#14d9b0]/20 sm:inline-flex"
            >
              Open Studio
            </Link>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/10 text-zinc-200 lg:hidden"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-white/[0.08] bg-canvas px-4 py-3 lg:hidden" aria-label="Mobile navigation">
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md border border-white/[0.08] bg-surface px-3 py-2 text-xs font-medium text-zinc-200 hover:border-white/20 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
