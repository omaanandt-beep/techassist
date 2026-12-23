"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { WifiOff, Menu, X } from "lucide-react";
import { useState } from "react";

const NAV_LINKS = [
  { href: "/app/scan/", label: "Scan" },
  { href: "/app/command/", label: "Command" },
  { href: "/app/decode/", label: "Decode" },
  { href: "/app/ask/", label: "Ask" },
  { href: "/app/reports/", label: "Reports" },
  { href: "/benchmarks/", label: "Benchmarks" },
  { href: "/security/", label: "Security" },
  { href: "/docs/", label: "Docs" },
];

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-zinc-100">
            <img
              src="/logo.png"
              alt="TechAssist logo"
              width={24}
              height={24}
              className="h-6 w-6 rounded-md border border-white/10"
            />
            <span>TechAssist</span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href.replace(/\/$/, "")));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-white/[0.08] text-white"
                      : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/[0.08] px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-400"
            title="Zero external LLM API calls — runs locally on 127.0.0.1"
          >
            <WifiOff className="h-3 w-3" />
            Offline
          </span>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-zinc-300 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-white/[0.08] bg-canvas px-4 py-3 lg:hidden" aria-label="Mobile navigation">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md border border-white/[0.06] bg-surface px-3 py-2 text-xs font-medium text-zinc-300 hover:text-white"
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
