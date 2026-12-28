import { CommandCheck } from "@/components/command-check";
import { DeferredPasteGuard, BlastRadiusClient } from "@/components/command-extras";
import { Badge } from "@/components/ui/badge";

export default function CommandPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <Badge className="mb-2 border-hairline-strong bg-accent text-accent-ink">
          Shared JSON rules · client-side + API
        </Badge>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Command Check, Paste-Guard &amp; Blast Radius
        </h1>
        <p className="mt-1.5 text-sm text-ink-secondary">
          Inspect single commands token by token, audit pasted multi-line scripts, and preview read-only glob file counts.
        </p>
      </div>

      <CommandCheck />
      <DeferredPasteGuard />
      <BlastRadiusClient />
    </div>
  );
}
