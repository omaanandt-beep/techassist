import { withBase } from "@/lib/assets";
import { cn } from "@/lib/utils";

export function BrandLogo({
  size = 24,
  showWordmark = true,
  className,
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <img
        src={withBase("/logo.svg")}
        alt="TechAssist shield logo"
        width={size}
        height={size}
        className="shrink-0 rounded-[6px] border border-white/10"
      />
      {showWordmark && (
        <span className="text-[15px] font-semibold tracking-tight text-zinc-100">
          TechAssist
        </span>
      )}
    </span>
  );
}
