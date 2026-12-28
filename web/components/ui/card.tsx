import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-lg border border-hairline bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6",
        className
      )}
      {...props}
    />
  );
}
