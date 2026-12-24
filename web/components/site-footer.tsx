import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-canvas py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="space-y-1.5">
          <BrandLogo size={20} />
          <p className="text-xs text-zinc-400">
            Local-first command safety &amp; PC diagnostic suite · MIT License
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-400">
          <Link href="/app/command/" className="hover:text-zinc-100">Command Check</Link>
          <Link href="/benchmarks/" className="hover:text-zinc-100">Benchmarks</Link>
          <Link href="/security/" className="hover:text-zinc-100">Security</Link>
          <Link href="/docs/" className="hover:text-zinc-100">Docs</Link>
          <a
            href="https://github.com/omaanandt-beep/techassist"
            target="_blank"
            rel="noreferrer"
            className="hover:text-zinc-100"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
