"use client";

import { useState } from "react";
import { UploadCloud, ShieldCheck, AlertTriangle, FileWarning } from "lucide-react";
import { parseDumpBuffer, type ParsedDumpResult } from "@/lib/dump-parser";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function DumpPage() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [result, setResult] = useState<ParsedDumpResult | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLoading(true);
    setFileName(file.name);
    try {
      const cap = file.slice(0, 16 * 1024 * 1024);
      const buf = await cap.arrayBuffer();
      setResult(parseDumpBuffer(buf));
    } catch {
      setResult({
        supported: false,
        format: "UNKNOWN",
        fileSizeBytes: file.size,
        bugcheckCode: null,
        modules: [],
        error: "Could not read file in browser.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Badge className="mb-3 border-[var(--accent-border)] bg-[var(--accent-dim)] text-[var(--accent)]">
        Client-Side Only · Zero Upload
      </Badge>
      <h1 className="text-3xl font-semibold tracking-tight text-white">
        Drop a Crash Dump (.dmp)
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-zinc-400">
        Inspect Windows <code className="font-mono text-zinc-200">MDMP</code> or <code className="font-mono text-zinc-200">PAGEDU64</code> minidump headers locally in your browser to extract the bugcheck code and module list.
      </p>

      <div className="mt-4 flex items-start gap-2.5 rounded-md border border-emerald-500/25 bg-emerald-500/[0.06] px-4 py-3 text-xs text-emerald-200">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
        <span>
          <strong>Privacy guarantee:</strong> Your dump file never leaves your device. Only the first 16 MB are read in browser memory via <code className="font-mono">File.arrayBuffer()</code>.
        </span>
      </div>

      <label
        htmlFor="dmp-file-input"
        className="mt-6 flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-white/20 bg-surface px-6 py-12 text-center transition-colors hover:border-[var(--accent)] hover:bg-elevated"
      >
        <UploadCloud className="h-8 w-8 text-[var(--accent)]" aria-hidden="true" />
        <span className="mt-3 text-sm font-medium text-white">
          Click to select a <code className="font-mono">.dmp</code> file
        </span>
        <span className="mt-1 text-xs text-zinc-400">
          Supports Windows Minidump (MDMP / PAGEDU64). Nothing is uploaded.
        </span>
        <input
          id="dmp-file-input"
          type="file"
          accept=".dmp,application/octet-stream"
          className="sr-only"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </label>

      {loading && (
        <Card className="mt-6 animate-pulse">
          <div className="h-4 w-48 rounded bg-white/10" />
          <div className="mt-3 h-3 w-full rounded bg-white/5" />
        </Card>
      )}

      {!loading && result && (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-sm font-medium text-white">
              {fileName}
            </div>
            <Badge
              className={
                result.supported
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }
            >
              {result.supported ? result.format : "UNSUPPORTED"}
            </Badge>
          </div>

          {!result.supported ? (
            <div className="mt-3 flex items-start gap-2 text-xs text-amber-300">
              <FileWarning className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{result.error}</span>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-white/[0.08] bg-canvas p-3">
                  <div className="font-mono text-[11px] uppercase text-zinc-400">BugCheck Code</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-white">
                    {result.bugcheckCode || "Not present in MDMP header"}
                  </div>
                </div>
                <div className="rounded-md border border-white/[0.08] bg-canvas p-3">
                  <div className="font-mono text-[11px] uppercase text-zinc-400">File Size</div>
                  <div className="mt-1 font-mono text-lg font-semibold text-white">
                    {(result.fileSizeBytes / 1024).toFixed(1)} KB
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 font-mono text-[11px] uppercase text-zinc-400">
                  Detected Modules ({result.modules.length})
                </div>
                {result.modules.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    No printable .sys/.dll/.exe module names found in the header slice.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {result.modules.map((mod) => (
                      <span
                        key={mod}
                        className="rounded-sm border border-white/[0.10] bg-canvas px-2 py-0.5 font-mono text-xs text-zinc-200"
                      >
                        {mod}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
