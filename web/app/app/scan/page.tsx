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
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge className="mb-2 border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            Strictly read-only collectors
          </Badge>
          <h1 className="text-2xl font-semibold tracking-tight text-white">System Scan & Crash Time Machine</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Calls local read-only collectors on 127.0.0.1:8000. Never modifies registry, services, or files.
          </p>
        </div>
        <Button onClick={runScan} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {loading ? "Scanning..." : "Run read-only scan"}
        </Button>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/[0.08] p-4 text-xs text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>{error} Showing an illustrative Crash Time Machine preview below.</div>
        </div>
      )}

      {!snapshot && !loading && !error && (
        <Card className="mt-6 py-10 text-center">
          <Activity className="mx-auto h-6 w-6 text-zinc-500" />
          <div className="mt-2 text-sm font-medium text-zinc-200">No scan captured yet</div>
          <p className="mt-1 text-xs text-zinc-500">
            Click &ldquo;Run read-only scan&rdquo; to inspect BugCheck events, ipconfig, DNS, disk SMART, battery, updates, and drivers.
          </p>
        </Card>
      )}

      {snapshot && (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-zinc-500">BugChecks (1001)</span>
              <Badge>{snapshot.bugchecks.status}</Badge>
            </div>
            <div className="mt-3 text-sm text-zinc-200">
              {snapshot.bugchecks.data ? `${snapshot.bugchecks.data.length} event(s)` : snapshot.bugchecks.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-zinc-500">Network / DNS</span>
              <Badge>{snapshot.network.status}</Badge>
            </div>
            <div className="mt-3 text-sm text-zinc-200">
              {snapshot.network.data ? `${snapshot.network.data.adapters.length} adapter(s)` : snapshot.network.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-zinc-500">Disks & SMART</span>
              <Badge>{snapshot.disks.status}</Badge>
            </div>
            <div className="mt-3 text-sm text-zinc-200">
              {snapshot.disks.data ? `${snapshot.disks.data.length} drive(s)` : snapshot.disks.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-zinc-500">Battery Health</span>
              <Badge>{snapshot.battery.status}</Badge>
            </div>
            <div className="mt-3 text-sm text-zinc-200">
              {snapshot.battery.data?.health_pct != null ? `${snapshot.battery.data.health_pct}%` : snapshot.battery.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-zinc-500">Recent Updates</span>
              <Badge>{snapshot.updates.status}</Badge>
            </div>
            <div className="mt-3 text-sm text-zinc-200">
              {snapshot.updates.data ? `${snapshot.updates.data.length} hotfix(es)` : snapshot.updates.reason || "unavailable"}
            </div>
          </Card>
          <Card>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase text-zinc-500">Recent Drivers</span>
              <Badge>{snapshot.drivers.status}</Badge>
            </div>
            <div className="mt-3 text-sm text-zinc-200">
              {snapshot.drivers.data ? `${snapshot.drivers.data.length} driver(s)` : snapshot.drivers.reason || "unavailable"}
            </div>
          </Card>
        </div>
      )}

      {/* Crash Time Machine Timeline */}
      <div className="mt-10">
        <div className="mb-4 flex items-center gap-2">
          <Clock className="h-4 w-4 text-zinc-400" />
          <h2 className="text-base font-semibold text-white">Crash Time Machine (10-minute pre-BugCheck window)</h2>
        </div>
        <Card className="p-0">
          <div className="divide-y divide-white/[0.06]">
            {SAMPLE_TIMELINE.map((ev) => {
              const color =
                ev.level === "Critical"
                  ? "text-red-400"
                  : ev.level === "Error"
                  ? "text-amber-400"
                  : ev.level === "Warning"
                  ? "text-sky-400"
                  : "text-zinc-400";
              return (
                <div key={ev.offset} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:items-center sm:gap-5">
                  <span className="w-16 shrink-0 font-mono text-xs tabular-nums text-zinc-500">{ev.offset}</span>
                  <span className={`w-24 shrink-0 font-mono text-[11px] font-medium ${color}`}>{ev.level}</span>
                  <span className="w-44 shrink-0 text-xs font-medium text-zinc-200">{ev.source}</span>
                  <span className="text-xs text-zinc-400">{ev.msg}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
