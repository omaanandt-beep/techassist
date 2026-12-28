"use client";

import { useEffect, useState } from "react";
import { Server, WifiOff } from "lucide-react";

const LOCAL_HEALTH = "http://127.0.0.1:8000/health";

export function LocalBackendBanner() {
  const [status, setStatus] = useState<"checking" | "online" | "offline">("checking");

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 1500);
    fetch(LOCAL_HEALTH, { signal: ctrl.signal })
      .then((res) => setStatus(res.ok ? "online" : "offline"))
      .catch(() => setStatus("offline"))
      .finally(() => clearTimeout(t));
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, []);

  if (status === "checking") return null;

  if (status === "online") {
    return (
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] px-4 py-2.5 text-sm font-medium text-[var(--verdict-safe-text)]">
        <Server className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="wrap-anywhere">
          Connected to local backend on <code className="font-mono font-semibold">127.0.0.1:8000</code>.
        </span>
      </div>
    );
  }

  return (
    <div className="mb-4 flex flex-col gap-2 rounded-md border border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] px-4 py-3 text-sm text-[var(--verdict-caution-text)] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-2">
        <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="wrap-anywhere">
          No local backend detected — start it for live Windows collectors &amp; ONNX retrieval.
        </span>
      </div>
      <code className="shrink-0 self-start rounded-sm border border-hairline-strong bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-ink sm:self-center">
        techassist serve
      </code>
    </div>
  );
}
