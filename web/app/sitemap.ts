import type { MetadataRoute } from "next";
import signaturesRaw from "@/lib/generated/signatures.json";

export const dynamic = "force-static";

const BASE = "https://omaanandt-beep.github.io/techassist";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "",
    "/benchmarks/",
    "/docs/",
    "/security/",
    "/app/command/",
    "/app/scan/",
    "/app/decode/",
    "/app/ask/",
    "/app/reports/",
    "/app/dump/",
  ].map((p) => ({
    url: `${BASE}${p}`,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1.0 : 0.8,
  }));

  const sigRoutes = (signaturesRaw as Array<{ id: string }>).map((sig) => ({
    url: `${BASE}/decode/${sig.id}/`,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...staticRoutes, ...sigRoutes];
}
