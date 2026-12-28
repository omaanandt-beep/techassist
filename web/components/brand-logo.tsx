import { withBase } from "@/lib/assets";
import { cn } from "@/lib/utils";

export function BrandLogo({
  size = 28,
  showWordmark = true,
  className,
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2.5", className)}>
      <img
        src={withBase("/logo.svg")}
        alt="TechAssist shield logo"
        width={size}
        height={size}
        className="shrink-0 rounded-[7px] border border-hairline-strong"
      />
      {showWordmark && (
        <span className="font-display text-[17px] font-bold tracking-tight text-ink">
          TechAssist
        </span>
      )}
    </span>
  );
}
