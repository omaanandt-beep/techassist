"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, Home, AlertTriangle } from "lucide-react";

/**
 * Graceful error boundary.
 * Specifically auto-recovers from Next.js `ChunkLoadError` caused when a user
 * clicks a link in an older tab right after a fresh GitHub Pages deployment.
 */
export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    const msg = String(error?.message || "");
    const isChunkError =
      /ChunkLoadError|Loading chunk \d+ failed|Failed to fetch dynamically imported module/i.test(
        msg
      );
    if (isChunkError && typeof window !== "undefined") {
      const key = "ta-chunk-reload-once";
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, "1");
        window.location.reload();
        return;
      }
      sessionStorage.removeItem(key);
    }
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-display text-2xl font-bold text-ink">
        Page updated — quick reload needed
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
        A newer version of TechAssist was deployed while this tab was open. Reloading grabs the latest files.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink transition-opacity hover:opacity-90"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reload page
        </button>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink-secondary hover:border-hairline-strong hover:text-ink"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink-secondary hover:border-hairline-strong hover:text-ink"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          Home
        </Link>
      </div>
    </div>
  );
}
