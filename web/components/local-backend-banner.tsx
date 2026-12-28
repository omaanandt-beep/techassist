"use client";

import { useEffect, useState } from "react";
import { Server, WifiOff } from "lucide-react";

const LOCAL_HEALTH = "http://127.0.0.1:8000/health";

export function LocalBackendBanner() {
  const [status, setStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    let cancelled = false;
    let ctrl: AbortController | null = null;
    let abortTimer: ReturnType<typeof setTimeout> | null = null;

    const probe = () => {
      if (cancelled) return;
      ctrl = new AbortController();
      abortTimer = setTimeout(() => ctrl?.abort(), 1200);
      fetch(LOCAL_HEALTH, { signal: ctrl.signal })
        .then((res) => {
          if (!cancelled) setStatus(res.ok ? "online" : "offline");
        })
        .catch(() => {
          if (!cancelled) setStatus("offline");
        })
        .finally(() => {
          if (abortTimer) clearTimeout(abortTimer);
        });
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    let idleId: number | null = null;
    let delayTimer: ReturnType<typeof setTimeout> | null = null;

    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(probe, { timeout: 2500 });
    } else {
      delayTimer = setTimeout(probe, 1800);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (delayTimer) clearTimeout(delayTimer);
      if (abortTimer) clearTimeout(abortTimer);
      ctrl?.abort();
    };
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
            : "No local backend detected — start it for live Windows collectors & ONNX retrieval."}
        </span>
      </div>
      <code className="shrink-0 self-start rounded-sm border border-hairline-strong bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-ink sm:self-center">
        techassist serve
      </code>
    </div>
  );
}
