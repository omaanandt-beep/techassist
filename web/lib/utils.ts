import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type RiskLevel = "SAFE" | "ADMIN" | "CAUTION" | "DANGEROUS";

export const SEVERITY_STYLES: Record<RiskLevel, { badge: string; token: string; dot: string; text: string }> = {
  SAFE: {
    badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
    token: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    dot: "bg-emerald-400",
    text: "text-emerald-400",
  },
  ADMIN: {
    badge: "border-sky-500/30 bg-sky-500/10 text-sky-400",
    token: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    dot: "bg-sky-400",
    text: "text-sky-400",
  },
  CAUTION: {
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-400",
    token: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    dot: "bg-amber-400",
    text: "text-amber-400",
  },
  DANGEROUS: {
    badge: "border-red-500/35 bg-red-500/10 text-red-400",
    token: "border-red-500/35 bg-red-500/10 text-red-300",
    dot: "bg-red-400",
    text: "text-red-400",
  },
};
