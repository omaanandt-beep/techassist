"use client";

import { useState } from "react";
import { Activity, Clock, Loader2, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getLocalApi } from "@/lib/api";

interface CollectorEnvelope<T> {
  status: string;
  data: T | null;
  reason?: string | null;
  read_only: boolean;
}

interface Snapshot {
  platform: string;
  collected_at: string;
  bugchecks: CollectorEnvelope<Array<{ timestamp: string; bugcheck_code: string; dump_path?: string }>>;
  network: CollectorEnvelope<{ hostname?: string; adapters: Array<{ name: string; ipv4?: string; default_gateway?: string; dns_servers: string[] }> }>;
  disks: CollectorEnvelope<Array<{ friendly_name: string; media_type: string; health_status: string; size_gb?: number }>>;
  battery: CollectorEnvelope<{ health_pct?: number; cycle_count?: number; status: string }>;
  updates: CollectorEnvelope<Array<{ hotfix_id: string; installed_on?: string }>>;
  drivers: CollectorEnvelope<Array<{ device_name: string; version: string; driver_date?: string }>>;
}

const SAMPLE_TIMELINE = [
  { offset: "-08:42", level: "Information", source: "Service Control Manager", msg: "Driver update service initiated background check." },
  { offset: "-05:18", level: "Warning", source: "WHEA-Logger", msg: "Corrected hardware error reported by CPU core / PCIe root." },
  { offset: "-01:09", level: "Error", source: "Kernel-Power", msg: "Power transition timeout during device wake state." },
  { offset: "00:00", level: "Critical", source: "BugCheck 1001", msg: "MEMORY_MANAGEMENT (0x0000001a) — minidump metadata ready." },
];

export default function ScanPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);

  async function runScan() {
    setLoading(true);
    setError(null);
    const res = await getLocalApi<Snapshot>("/api/collectors/snapshot", 10000);
    setLoading(false);
    if (res.ok) {
      setSnapshot(res.data);
    } else {
      setError(res.error);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <Badge className="mb-2 border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]">
            Strictly read-only collectors
          </Badge>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            System Scan &amp; Crash Time Machine
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Calls local read-only collectors on <code className="font-mono font-semibold text-ink">127.0.0.1:8000</code>. Never modifies registry, services, or files.
          </p>
        </div>
        <Button onClick={runScan} disabled={loading} className="shrink-0 self-start sm:self-auto">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
          {loading ? "Scanning..." : "Run read-only scan"}
        </Button>
      </div>

      {loading && (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((k) => (
            <Card key={k} className="animate-pulse">
              <div className="h-3 w-28 rounded bg-elevated" />
              <div className="mt-3 h-5 w-40 rounded bg-elevated" />
            </Card>
          ))}
        </div>
      )}

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-md border border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] p-4 text-sm text-[var(--verdict-caution-text)]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="wrap-anywhere">
            {error} Showing an illustrative Crash Time Machine preview (<strong>sample data</strong>) below.
          </div>
        </div>
      )}

      {!snapshot && !loading && !error && (
        <Card className="mt-6 py-10 text-center">
          <Activity className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
          <div className="mt-2 font-display text-base font-bold text-ink">No scan captured yet</div>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-secondary">
            Click &ldquo;Run read-only scan&rdquo; to inspect BugCheck events, ipconfig, DNS, disk SMART, battery, updates, and drivers.
          </p>
        </Card>
      )}

      {snapshot && (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase text-ink-muted">BugChecks (1001)</span>
              <Badge>{snapshot.bugchecks.status}</Badge>
            </div>
            <div className="mt-3 text-sm font-medium text-ink">
              {snapshot.bugchecks.data ? `${snapshot.bugchecks.data.length} event(s)` : snapshot.bugchecks.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase text-ink-muted">Network / DNS</span>
              <Badge>{snapshot.network.status}</Badge>
            </div>
            <div className="mt-3 text-sm font-medium text-ink">
              {snapshot.network.data ? `${snapshot.network.data.adapters.length} adapter(s)` : snapshot.network.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase text-ink-muted">Disks &amp; SMART</span>
              <Badge>{snapshot.disks.status}</Badge>
            </div>
            <div className="mt-3 text-sm font-medium text-ink">
              {snapshot.disks.data ? `${snapshot.disks.data.length} drive(s)` : snapshot.disks.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase text-ink-muted">Battery Health</span>
              <Badge>{snapshot.battery.status}</Badge>
            </div>
            <div className="mt-3 text-sm font-medium text-ink">
              {snapshot.battery.data?.health_pct != null ? `${snapshot.battery.data.health_pct}%` : snapshot.battery.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase text-ink-muted">Recent Updates</span>
              <Badge>{snapshot.updates.status}</Badge>
            </div>
            <div className="mt-3 text-sm font-medium text-ink">
              {snapshot.updates.data ? `${snapshot.updates.data.length} hotfix(es)` : snapshot.updates.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold uppercase text-ink-muted">Recent Drivers</span>
              <Badge>{snapshot.drivers.status}</Badge>
            </div>
            <div className="mt-3 text-sm font-medium text-ink">
              {snapshot.drivers.data ? `${snapshot.drivers.data.length} driver(s)` : snapshot.drivers.reason || "unavailable"}
            </div>
          </Card>
        </div>
      )}

      {/* Crash Time Machine Timeline */}
      <div className="mt-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-ink" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">
              Crash Time Machine (10-minute pre-BugCheck window)
            </h2>
          </div>
          <Badge className="border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]">
            sample data
          </Badge>
        </div>
        <Card className="overflow-hidden p-0 sm:p-0">
          <div className="divide-y divide-hairline">
            {SAMPLE_TIMELINE.map((ev) => {
              const color =
                ev.level === "Critical"
                  ? "text-[var(--verdict-dangerous-text)]"
                  : ev.level === "Error"
                  ? "text-[var(--verdict-caution-text)]"
                  : ev.level === "Warning"
                  ? "text-[var(--verdict-admin-text)]"
                  : "text-ink-muted";
              return (
                <div
                  key={ev.offset}
                  className="flex min-w-0 flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-5"
                >
                  <span className="w-16 shrink-0 font-mono text-xs font-semibold tabular-nums text-ink-muted">
                    {ev.offset}
                  </span>
                  <span className={`w-24 shrink-0 font-mono text-xs font-bold ${color}`}>
                    {ev.level}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-ink sm:w-44">
                    {ev.source}
                  </span>
                  <span className="min-w-0 text-xs text-ink-secondary wrap-anywhere">
                    {ev.msg}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
