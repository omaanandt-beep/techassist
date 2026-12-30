"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, WifiOff, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { ScrollProgress } from "@/components/scroll-progress";

const PRIMARY_NAV = [
  { href: "/", label: "Check", external: false },
  { href: "/app/command/", label: "Studio", external: false },
  { href: "/play/", label: "Play", external: false },
  { href: "/benchmarks/", label: "Benchmarks", external: false },
  { href: "/docs/", label: "Docs", external: false },
  { href: "https://github.com/omaanandt-beep/techassist", label: "GitHub", external: true },
];

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const insideApp = pathname.startsWith("/app/");

  return (
    <header className="sticky top-0 z-50 border-b border-hairline bg-canvas/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-6">
          <Link
            href="/"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-sm pr-1"
            aria-label="TechAssist home"
          >
            <BrandLogo size={28} />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {PRIMARY_NAV.map((item) => {
              if (item.external) {
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-sm px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-elevated hover:text-ink"
                  >
                    {item.label}
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                  </a>
                );
              }
              const active =
                item.href === "/"
                  ? pathname === "/" || pathname === ""
                  : pathname.startsWith(item.href.replace(/\/$/, ""));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex min-h-[38px] items-center rounded-full px-3.5 text-sm font-medium transition-all duration-200 active:scale-[0.97]",
                    active
                      ? "bg-accent-soft text-accent-text shadow-[inset_0_0_0_1px_var(--accent-border)]"
                      : "text-ink-secondary hover:bg-elevated/90 hover:text-ink"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {insideApp && (
            <span
              className="hidden items-center gap-1.5 rounded-full border border-hairline bg-elevated px-3 py-1 font-mono text-[11px] font-semibold text-ink-secondary sm:inline-flex"
              title="Runs locally in your browser or on 127.0.0.1 — zero cloud LLM calls"
            >
              <WifiOff className="h-3 w-3" aria-hidden="true" />
              Zero cloud
            </span>
          )}

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm border border-hairline bg-surface text-ink md:hidden"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            aria-controls="mobile-nav-drawer"
          >
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-nav-drawer"
          className="border-t border-hairline bg-surface px-4 py-3 md:hidden"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col gap-1.5">
            {PRIMARY_NAV.map((item) =>
              item.external ? (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpen(false)}
                  className="flex min-h-[44px] items-center justify-between rounded-sm border border-hairline bg-canvas px-4 text-sm font-semibold text-ink hover:bg-elevated"
                >
                  {item.label}
                  <ArrowUpRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex min-h-[44px] items-center rounded-sm border px-4 text-sm font-semibold",
                    (item.href === "/"
                      ? pathname === "/" || pathname === ""
                      : pathname.startsWith(item.href.replace(/\/$/, "")))
                      ? "border-accent-border bg-accent-soft text-ink"
                      : "border-hairline bg-canvas text-ink hover:bg-elevated"
                  )}
                >
                  {item.label}
                </Link>
              )
            )}
          </div>
        </nav>
      )}
      <ScrollProgress />
    </header>
  );
}
