import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export type RiskLevel = "SAFE" | "ADMIN" | "REVIEW" | "CAUTION" | "DANGEROUS";

export const SEVERITY_STYLES: Record<
  RiskLevel,
  { badge: string; token: string; dot: string; text: string; stamp: string; bar: string }
> = {
  SAFE: {
    badge:
      "border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]",
    token:
      "border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]",
    dot: "bg-[var(--verdict-safe-dot)]",
    text: "text-[var(--verdict-safe-text)]",
    stamp:
      "border-[var(--verdict-safe-border)] bg-[var(--verdict-safe-bg)] text-[var(--verdict-safe-text)]",
    bar: "bg-[var(--verdict-safe-dot)]",
  },
  ADMIN: {
    badge:
      "border-[var(--verdict-admin-border)] bg-[var(--verdict-admin-bg)] text-[var(--verdict-admin-text)]",
    token:
      "border-[var(--verdict-admin-border)] bg-[var(--verdict-admin-bg)] text-[var(--verdict-admin-text)]",
    dot: "bg-[var(--verdict-admin-dot)]",
    text: "text-[var(--verdict-admin-text)]",
    stamp:
      "border-[var(--verdict-admin-border)] bg-[var(--verdict-admin-bg)] text-[var(--verdict-admin-text)]",
    bar: "bg-[var(--verdict-admin-dot)]",
  },
  REVIEW: {
    badge:
      "border-[var(--verdict-review-border)] bg-[var(--verdict-review-bg)] text-[var(--verdict-review-text)]",
    token:
      "border-[var(--verdict-review-border)] bg-[var(--verdict-review-bg)] text-[var(--verdict-review-text)]",
    dot: "bg-[var(--verdict-review-dot)]",
    text: "text-[var(--verdict-review-text)]",
    stamp:
      "border-[var(--verdict-review-border)] bg-[var(--verdict-review-bg)] text-[var(--verdict-review-text)]",
    bar: "bg-[var(--verdict-review-dot)]",
  },
  CAUTION: {
    badge:
      "border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]",
    token:
      "border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]",
    dot: "bg-[var(--verdict-caution-dot)]",
    text: "text-[var(--verdict-caution-text)]",
    stamp:
      "border-[var(--verdict-caution-border)] bg-[var(--verdict-caution-bg)] text-[var(--verdict-caution-text)]",
    bar: "bg-[var(--verdict-caution-dot)]",
  },
  DANGEROUS: {
    badge:
      "border-[var(--verdict-dangerous-border)] bg-[var(--verdict-dangerous-bg)] text-[var(--verdict-dangerous-text)]",
    token:
      "border-[var(--verdict-dangerous-border)] bg-[var(--verdict-dangerous-bg)] text-[var(--verdict-dangerous-text)]",
    dot: "bg-[var(--verdict-dangerous-dot)]",
    text: "text-[var(--verdict-dangerous-text)]",
    stamp:
      "border-[var(--verdict-dangerous-border)] bg-[var(--verdict-dangerous-bg)] text-[var(--verdict-dangerous-text)]",
    bar: "bg-[var(--verdict-dangerous-dot)]",
  },
};
