"use client";

import { useState } from "react";
import { Loader2, Send, AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { postLocalApi } from "@/lib/api";

interface AskResponse {
  matched: boolean;
  score: number;
  confidence: string;
  category?: string;
  question?: string;
  answer: string;
  response_time_ms: number;
  match_method: string;
}

export default function AskPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AskResponse | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    const res = await postLocalApi<AskResponse>("/api/ask", { query });
    setLoading(false);
    if (res.ok) setResult(res.data);
    else setError(res.error);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Badge className="mb-2 border-hairline-strong bg-accent text-accent-ink">
        Hybrid + ONNX bge-small-en-v1.5
      </Badge>
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
        Ask TechAssist
      </h1>
      <p className="mt-1.5 text-sm text-ink-secondary">
        Queries the local FastAPI retrieval endpoint at <code className="font-mono font-semibold text-ink">127.0.0.1:8000/api/ask</code>.
      </p>

      <form onSubmit={submit} className="mt-5 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="ask-query-input" className="sr-only">
          Question for TechAssist local knowledge base
        </label>
        <input
          id="ask-query-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Wi-Fi connected but no internet, git merge conflict..."
          className="min-h-[44px] flex-1 rounded-sm border-2 border-hairline-strong bg-surface px-4 py-2.5 text-[16px] text-ink placeholder:text-ink-muted focus:border-accent-border focus:outline-none sm:text-sm"
        />
        <Button type="submit" disabled={loading || !query.trim()} className="shrink-0">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
          Ask
        </Button>
      </form>

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-md border border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] p-4 text-sm text-[var(--verdict-caution-text)]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="wrap-anywhere">
            {error} Start the backend with <code className="font-mono font-semibold">techassist serve</code>.
          </span>
        </div>
      )}

      {!result && !loading && !error && (
        <Card className="mt-6 py-10 text-center text-sm text-ink-muted">
          Ask any Windows, networking, cybersecurity, gaming, or developer question above.
        </Card>
      )}

      {loading && (
        <Card className="mt-6 animate-pulse">
          <div className="h-4 w-36 rounded bg-elevated" />
          <div className="mt-3 h-3 w-full rounded bg-elevated" />
          <div className="mt-2 h-3 w-2/3 rounded bg-elevated" />
        </Card>
      )}

      {result && !loading && (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge
              className={
                result.matched
                  ? "border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]"
                  : "border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]"
              }
            >
              {result.matched ? `${Math.round(result.score * 100)}% ${result.confidence}` : "No high-confidence match"}
            </Badge>
            <span className="font-mono text-xs text-ink-muted">
              {result.response_time_ms.toFixed(1)} ms · {result.match_method}
            </span>
          </div>
          {result.question && (
            <h2 className="mt-3 font-display text-base font-bold text-ink">{result.question}</h2>
          )}
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-secondary wrap-anywhere">
            {result.answer}
          </p>
        </Card>
      )}
    </div>
  );
}
