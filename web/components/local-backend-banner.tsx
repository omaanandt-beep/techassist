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
      <div className="mb-6 flex items-center gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/[0.06] px-3.5 py-2 text-xs text-emerald-300">
        <Server className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Connected to local backend on <code className="font-mono">127.0.0.1:8000</code>.</span>
      </div>
    );
  }

  return (
    <div className="mb-6 flex flex-col gap-1 rounded-md border border-amber-500/25 bg-amber-500/[0.06] px-3.5 py-2.5 text-xs text-amber-200 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-2">
        <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
        <span>No local backend detected — start it for live Windows collectors &amp; ONNX retrieval.</span>
      </div>
      <code className="shrink-0 rounded-sm bg-canvas px-2 py-0.5 font-mono text-[11px] text-zinc-100">
        techassist serve
      </code>
    </div>
  );
}
