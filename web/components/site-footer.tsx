import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-canvas py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-2.5 text-xs text-zinc-500">
          <span className="font-mono text-zinc-300">TechAssist</span>
          <span>·</span>
          <span>Local-first IT diagnostic suite (MIT License)</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
          <Link href="/security/" className="hover:text-zinc-200">Security</Link>
          <Link href="/benchmarks/" className="hover:text-zinc-200">Benchmarks</Link>
          <Link href="/docs/" className="hover:text-zinc-200">Docs</Link>
          <a
            href="https://github.com/omaanandt-beep/techassist-it-copilot"
            target="_blank"
            rel="noreferrer"
            className="hover:text-zinc-200"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
