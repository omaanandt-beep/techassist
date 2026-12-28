import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Terminal } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import signaturesRaw from "@/lib/generated/signatures.json";

interface SignatureEntry {
  id: string;
  name: string;
  category: string;
  severity: string;
  patterns: string[];
  root_cause: string;
  steps: string[];
  commands?: string[];
}

const SIGNATURES = signaturesRaw as SignatureEntry[];

export function generateStaticParams() {
  return SIGNATURES.map((sig) => ({ slug: sig.id }));
}

export function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  return params.then(({ slug }) => {
    const sig = SIGNATURES.find((s) => s.id === slug);
    if (!sig) return { title: "Error Signature" };
    return {
      title: sig.name,
      description: sig.root_cause,
    };
  });
}

function sigSeverityBadge(severity: string) {
  if (severity === "Critical")
    return "border-[var(--verdict-dangerous-border)] bg-[var(--verdict-dangerous-bg)] text-[var(--verdict-dangerous-text)]";
  if (severity === "High")
    return "border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]";
  if (severity === "Medium")
    return "border-[var(--verdict-admin-border)] bg-[var(--verdict-admin-bg)] text-[var(--verdict-admin-text)]";
  return "border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]";
}

export default async function SignaturePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sig = SIGNATURES.find((s) => s.id === slug);
  if (!sig) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: sig.name,
    articleSection: sig.category,
    description: sig.root_cause,
    author: { "@type": "Person", name: "Om Tripathi" },
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Link
        href="/app/decode/"
        className="mb-5 inline-flex min-h-[44px] items-center gap-1.5 font-mono text-xs font-semibold text-ink-secondary hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Error Decoder
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <Badge className="border-hairline-strong bg-accent text-accent-ink">
          {sig.category}
        </Badge>
        <Badge className={sigSeverityBadge(sig.severity)}>
          {sig.severity}
        </Badge>
      </div>

      <h1 className="mt-3 break-words font-display text-2xl font-bold tracking-tight text-ink sm:text-4xl">
        {sig.name}
      </h1>

      <Card className="mt-6">
        <div className="font-mono text-xs font-semibold uppercase text-ink-muted">Root Cause</div>
        <p className="mt-2 text-sm leading-relaxed text-ink">{sig.root_cause}</p>

        <div className="mt-5 font-mono text-xs font-semibold uppercase text-ink-muted">
          Matched Patterns
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {sig.patterns.map((p) => (
            <code
              key={p}
              className="rounded-sm border border-hairline bg-canvas px-2 py-1 font-mono text-xs text-ink wrap-anywhere"
            >
              {p}
            </code>
          ))}
        </div>
      </Card>

      <Card className="mt-4">
        <div className="font-mono text-xs font-semibold uppercase text-ink-muted">
          Step-by-Step Fix
        </div>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink">
          {sig.steps.map((step, i) => (
            <li key={i} className="wrap-anywhere">{step}</li>
          ))}
        </ol>

        {sig.commands && sig.commands.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 flex items-center gap-1.5 font-mono text-xs font-semibold uppercase text-ink-muted">
              <Terminal className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
              Suggested Commands (verify before running)
            </div>
            <div className="space-y-1.5">
              {sig.commands.map((c) => (
                <code
                  key={c}
                  className="block rounded-md border border-hairline bg-canvas px-3 py-2.5 font-mono text-xs font-medium text-ink wrap-anywhere"
                >
                  {c}
                </code>
              ))}
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
