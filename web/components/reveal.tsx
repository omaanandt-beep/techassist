import { cn } from "@/lib/utils";

/**
 * Zero-JS Server-compatible section container (replaces opacity-0 reveals
 * that triggered axe contrast false-positives and mobile hydration cost).
 */
export function Reveal({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn(className)}>{children}</div>;
}
