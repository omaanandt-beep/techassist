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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Badge className="mb-2">Hybrid + ONNX bge-small-en-v1.5</Badge>
      <h1 className="text-2xl font-semibold tracking-tight text-white">Ask TechAssist</h1>
      <p className="mt-1 text-xs text-zinc-400">
        Queries the local FastAPI retrieval endpoint at <code className="font-mono text-zinc-200">127.0.0.1:8000/api/ask</code>.
      </p>

      <form onSubmit={submit} className="mt-5 flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. Wi-Fi connected but no internet, laptop overheating, git merge conflict..."
          className="flex-1 rounded-lg border border-white/[0.08] bg-surface px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-white/25 focus:outline-none"
        />
        <Button type="submit" disabled={loading || !query.trim()}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Ask
        </Button>
      </form>

      {error && (
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.08] p-4 text-xs text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error} Start the backend with <code className="font-mono">techassist serve</code> or use the Streamlit UI.</span>
        </div>
      )}

      {!result && !loading && !error && (
        <Card className="mt-6 py-10 text-center text-xs text-zinc-500">
          Ask any Windows, networking, cybersecurity, gaming, or developer question above.
        </Card>
      )}

      {result && (
        <Card className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge className={result.matched ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" : "border-amber-500/30 bg-amber-500/10 text-amber-400"}>
              {result.matched ? `${Math.round(result.score * 100)}% ${result.confidence}` : "No high-confidence match"}
            </Badge>
            <span className="font-mono text-[11px] text-zinc-500">
              {result.response_time_ms.toFixed(1)} ms · {result.match_method}
            </span>
          </div>
          {result.question && (
            <h2 className="mt-3 text-sm font-semibold text-white">{result.question}</h2>
          )}
          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">{result.answer}</p>
        </Card>
      )}
    </div>
  );
}
