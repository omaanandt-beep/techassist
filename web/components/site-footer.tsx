import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

const STUDIO_LINKS = [
  { href: "/app/command/", label: "Command Check" },
  { href: "/app/scan/", label: "System Scan" },
  { href: "/app/decode/", label: "Error Decoder" },
  { href: "/app/dump/", label: "Crash Dump (.dmp)" },
  { href: "/app/ask/", label: "Ask (Local KB)" },
  { href: "/app/reports/", label: "Redacted Reports" },
];

const PROJECT_LINKS = [
  { href: "/features/", label: "Features" },
  { href: "/play/", label: "Interactive Lab" },
  { href: "/benchmarks/", label: "Benchmarks & Misses" },
  { href: "/security/", label: "Security Guarantee" },
  { href: "/docs/", label: "Docs & Agent Setup" },
  { href: "https://pypi.org/project/techassist/", label: "PyPI Package", external: true },
  { href: "https://github.com/omaanandt-beep/techassist", label: "GitHub Repository", external: true },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-elevated/60 pb-[calc(2.5rem+env(safe-area-inset-bottom))] pt-12">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-12">
        <div className="min-w-0 space-y-3 md:col-span-5">
          <BrandLogo size={26} />
          <p className="max-w-sm text-sm leading-relaxed text-ink-secondary">
            Rule-based command safety checker, guard for AI coding agents, and read-only PC diagnostics. Runs locally.
          </p>
          <p className="font-mono text-xs text-ink-muted">
            MIT License · v0.4.2 · Never executes scanned commands
          </p>
        </div>

        <div className="min-w-0 md:col-span-4">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Studio Tools
          </h2>
          <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2 md:grid-cols-1">
            {STUDIO_LINKS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="inline-flex min-h-[44px] items-center text-sm text-ink-secondary transition-colors hover:text-ink hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 md:col-span-3">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Project
          </h2>
          <ul className="mt-3 space-y-1">
            {PROJECT_LINKS.map((item) => (
              <li key={item.href}>
                {item.external ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center text-sm text-ink-secondary transition-colors hover:text-ink hover:underline"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    href={item.href}
                    className="inline-flex min-h-[44px] items-center text-sm text-ink-secondary transition-colors hover:text-ink hover:underline"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
