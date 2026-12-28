import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-border disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "border-2 border-hairline-strong bg-accent text-accent-ink hover:brightness-95 shadow-[2px_2px_0_var(--border-strong)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none",
        ink:
          "border border-hairline-strong bg-ink text-canvas hover:opacity-90",
        outline:
          "border border-hairline-strong bg-surface text-ink hover:bg-elevated",
        ghost:
          "text-ink-secondary hover:bg-elevated hover:text-ink",
        subtle:
          "border border-hairline bg-elevated text-ink hover:border-hairline-strong",
      },
      size: {
        default: "px-4 py-2",
        sm: "min-h-[44px] px-3.5 text-xs sm:min-h-[38px]",
        lg: "min-h-[48px] px-6 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = "Button";
