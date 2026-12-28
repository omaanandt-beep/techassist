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
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Badge className="mb-3 border-hairline-strong bg-accent text-accent-ink">
        Client-Side Only · Zero Upload
      </Badge>
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
        Inspect a Crash Dump (.dmp)
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-secondary">
        Inspect Windows <code className="font-mono font-semibold text-ink">MDMP</code> or <code className="font-mono font-semibold text-ink">PAGEDU64</code> minidump headers locally in your browser to extract the bugcheck code and module list.
      </p>

      <div className="mt-4 flex items-start gap-2.5 rounded-md border border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] px-4 py-3 text-sm text-[var(--verdict-safe-text)]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="wrap-anywhere">
          <strong>Privacy guarantee:</strong> Your dump file never leaves your device. Only the first 16 MB are read in browser memory via <code className="font-mono font-semibold">File.arrayBuffer()</code>. The status banner probe checks <code className="font-mono font-semibold">127.0.0.1:8000/health</code> strictly on your own machine and never uploads any file.
        </span>
      </div>

      <label
        htmlFor="dmp-file-input"
        className="mt-6 flex min-h-[160px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-hairline-strong bg-surface px-6 py-12 text-center transition-colors hover:bg-elevated"
      >
        <UploadCloud className="h-9 w-9 text-ink" aria-hidden="true" />
        <span className="mt-3 font-display text-base font-bold text-ink">
          Click to select a <code className="font-mono">.dmp</code> file
        </span>
        <span className="mt-1 text-xs text-ink-secondary">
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
          <div className="h-4 w-48 rounded bg-elevated" />
          <div className="mt-3 h-3 w-full rounded bg-elevated" />
        </Card>
      )}

      {!loading && result && (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-sm font-bold text-ink wrap-anywhere">
              {fileName}
            </div>
            <Badge
              className={
                result.supported
                  ? "border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]"
                  : "border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]"
              }
            >
              {result.supported ? result.format : "UNSUPPORTED"}
            </Badge>
          </div>

          {!result.supported ? (
            <div className="mt-3 flex items-start gap-2 text-sm text-[var(--verdict-caution-text)]">
              <FileWarning className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="wrap-anywhere">{result.error}</span>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-hairline bg-canvas p-3.5">
                  <div className="font-mono text-xs font-semibold uppercase text-ink-muted">
                    BugCheck Code
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-ink wrap-anywhere">
                    {result.bugcheckCode || "Not present in MDMP header"}
                  </div>
                </div>
                <div className="rounded-md border border-hairline bg-canvas p-3.5">
                  <div className="font-mono text-xs font-semibold uppercase text-ink-muted">
                    File Size
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold text-ink">
                    {(result.fileSizeBytes / 1024).toFixed(1)} KB
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-2 font-mono text-xs font-semibold uppercase text-ink-muted">
                  Detected Modules ({result.modules.length})
                </div>
                {result.modules.length === 0 ? (
                  <p className="flex items-center gap-1.5 text-sm text-ink-secondary">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--verdict-caution-text)]" aria-hidden="true" />
                    No printable .sys/.dll/.exe module names found in the header slice.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {result.modules.map((mod) => (
                      <span
                        key={mod}
                        className="rounded-sm border border-hairline bg-canvas px-2 py-0.5 font-mono text-xs text-ink wrap-anywhere"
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
