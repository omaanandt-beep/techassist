"use client";

import { useEffect, useState } from "react";
import { Server, WifiOff, RefreshCw } from "lucide-react";

const LOCAL_HEALTH = "http://127.0.0.1:8000/health";

export function LocalBackendBanner() {
  const [status, setStatus] = useState<"idle" | "checking" | "online" | "offline">("idle");

  const runProbe = () => {
    setStatus("checking");
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1200);
    fetch(LOCAL_HEALTH, { signal: ctrl.signal })
      .then((res) => setStatus(res.ok ? "online" : "offline"))
      .catch(() => setStatus("offline"))
      .finally(() => clearTimeout(timer));
  };

  // Auto-probe only when running on localhost (avoids ERR_CONNECTION_REFUSED console noise on public Pages)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const host = window.location.hostname;
    if (host === "127.0.0.1" || host === "localhost") {
      runProbe();
    }
  }, []);

  if (status === "online") {
    return (
      <div className="mb-4 flex min-h-[46px] flex-wrap items-center gap-2 rounded-md border border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] px-4 py-2.5 text-sm font-medium text-[var(--verdict-safe-text)]">
        <Server className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="wrap-anywhere">
          Connected to local backend on <code className="font-mono font-semibold">127.0.0.1:8000</code>.
        </span>
      </div>
    );
  }

  return (
    <div className="mb-4 flex min-h-[46px] flex-col gap-2 rounded-md border border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] px-4 py-2.5 text-sm text-[var(--verdict-caution-text)] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-2">
        <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="wrap-anywhere">
          {status === "checking"
            ? "Checking for local backend on 127.0.0.1:8000…"
            : status === "offline"
              ? "No local backend detected — start it for live Windows collectors & ONNX retrieval."
              : "Browser-only mode active. Start local backend for Windows collectors & ONNX retrieval."}
        </span>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-center">
        <button
          type="button"
          onClick={runProbe}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-sm border border-hairline-strong bg-surface px-3 font-mono text-xs font-semibold text-ink hover:bg-accent hover:text-accent-ink"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${status === "checking" ? "animate-spin" : ""}`} aria-hidden="true" />
          Check local
        </button>
        <code className="rounded-sm border border-hairline-strong bg-surface px-2.5 py-1.5 font-mono text-xs font-semibold text-ink">
          techassist serve
        </code>
      </div>
    </div>
  );
}
