import type { Metadata } from "next";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Security & Read-Only Guarantee",
  description:
    "How TechAssist guarantees zero execution of inspected commands, read-only Windows collectors, fail-closed defaults, and automatic secret redaction.",
};
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Lock, Eye, Terminal, Server, FileCheck } from "lucide-react";

const GUARANTEES = [
  {
    icon: Eye,
    title: "Strictly read-only collectors",
    detail: "Windows collectors invoke fixed, allow-listed commands with shell=False (Get-WinEvent, ipconfig /all, Get-PhysicalDisk, powercfg /xml, Get-HotFix, Win32_PnPSignedDriver). Registry, services, and user files are never modified.",
  },
  {
    icon: Terminal,
    title: "Unparseable commands are never SAFE",
    detail: "The token-based inspector (shlex + PowerShell/CMD deobfuscation) enforces a hard fail-closed invariant: unmatched quotes, broken escapes, or control characters return CAUTION or higher.",
  },
  {
    icon: FileCheck,
    title: "Fix scripts are generated, never executed",
    detail: "Generated PowerShell and Bash scripts default to dry-run ($DryRun = -not $Execute / DRY_RUN=1), include a matching rollback script, and emit a SHA-256 receipt with executed=false.",
  },
  {
    icon: Lock,
    title: "Automatic secret redaction on export",
    detail: "Markdown and HTML report exporters strip private key blocks, OpenAI/GitHub/AWS keys, JWTs, Bearer tokens, URL credentials, key-value passwords, emails, and user home paths (C:\\Users\\<name>\\).",
  },
  {
    icon: Server,
    title: "Bound strictly to 127.0.0.1",
    detail: "The local FastAPI diagnostic service binds to 127.0.0.1 (loopback only), preventing exposure to external networks.",
  },
  {
    icon: ShieldCheck,
    title: "Read-only Blast Radius estimates",
    detail: "Glob expansion reports file counts, total bytes, and git-tracked matches strictly via read-only filesystem calls and labels every output as an estimate.",
  },
];

export default function SecurityPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      <Badge className="mb-3 border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]">
        Security &amp; Read-Only Guarantee
      </Badge>
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        Designed to inspect, never to surprise.
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-secondary sm:text-base">
        TechAssist treats every diagnostic action as untrusted until verified. No commands, crash dumps, or logs leave your machine, no cloud LLM sees your data, and no remediation script runs automatically. The public documentation site uses a cookie-free, anonymous page-view counter (GoatCounter) for aggregate traffic counts only.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {GUARANTEES.map((g) => {
          const Icon = g.icon;
          return (
            <Card key={g.title}>
              <Icon className="h-5 w-5 text-[var(--verdict-safe-text)]" aria-hidden="true" />
              <h2 className="mt-3 font-display text-base font-bold text-ink">{g.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary wrap-anywhere">{g.detail}</p>
            </Card>
          );
        })}
      </div>

      <Card className="mt-8">
        <h2 className="font-display text-lg font-bold text-ink">Minidump Privacy Scope</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          The Crash Time Machine minidump parser is intentionally restricted to reading header metadata only: the bugcheck code (<code className="font-mono font-semibold text-ink">PAGEDU64</code> / <code className="font-mono font-semibold text-ink">MDMP</code> ExceptionStream) and the loaded module filename list (<code className="font-mono font-semibold text-ink">ModuleListStream</code>, type 4). It never parses process memory, stacks, or user heap contents, and caps file reads at 16 MB.
        </p>
      </Card>
    </div>
  );
}
