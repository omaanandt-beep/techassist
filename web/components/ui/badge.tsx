import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1.5 rounded-full border border-hairline bg-elevated px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wide text-ink-secondary",
        className
      )}
      {...props}
    />
  );
}
