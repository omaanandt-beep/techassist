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
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Link
        href="/app/decode/"
        className="mb-6 inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400 hover:text-zinc-100"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Error Decoder
      </Link>

      <div className="flex flex-wrap items-center gap-2">
        <Badge className="border-[var(--accent-border)] bg-[var(--accent-dim)] text-[var(--accent)]">
          {sig.category}
        </Badge>
        <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-300">
          {sig.severity}
        </Badge>
      </div>

      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">
        {sig.name}
      </h1>

      <Card className="mt-6">
        <div className="font-mono text-[11px] uppercase text-zinc-400">Root Cause</div>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">{sig.root_cause}</p>

        <div className="mt-5 font-mono text-[11px] uppercase text-zinc-400">Matched Patterns</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {sig.patterns.map((p) => (
            <code
              key={p}
              className="rounded-sm border border-white/[0.10] bg-canvas px-2 py-0.5 font-mono text-xs text-zinc-200"
            >
              {p}
            </code>
          ))}
        </div>
      </Card>

      <Card className="mt-4">
        <div className="font-mono text-[11px] uppercase text-zinc-400">Step-by-Step Fix</div>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-zinc-200">
          {sig.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>

        {sig.commands && sig.commands.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] uppercase text-zinc-400">
              <Terminal className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden="true" />
              Suggested Commands (verify before running)
            </div>
            <div className="space-y-1.5">
              {sig.commands.map((c) => (
                <code
                  key={c}
                  className="block overflow-x-auto rounded-md border border-white/[0.08] bg-canvas px-3 py-2 font-mono text-xs text-zinc-100"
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
