"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Subtle Apple-inspired cursor-tracked specular glow & gentle 3D tilt wrapper.
 * Automatically inert on touch/coarse pointers and respects prefers-reduced-motion.
 */
export function TiltCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [glow, setGlow] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 3.2;
    const ry = (px - 0.5) * 3.2;
    setStyle({
      transform: `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale3d(1.005, 1.005, 1.005)`,
      transition: "transform 120ms cubic-bezier(0.22, 1, 0.36, 1)",
    });
    setGlow({ x: px * 100, y: py * 100, active: true });
  };

  const handleLeave = () => {
    setStyle({
      transform: "perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)",
      transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
    });
    setGlow((g) => ({ ...g, active: false }));
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={style}
      className={cn("relative min-w-0 will-change-transform", className)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px z-10 rounded-lg opacity-0 transition-opacity duration-300"
        style={{
          opacity: glow.active ? 1 : 0,
          background: `radial-gradient(480px circle at ${glow.x}% ${glow.y}%, rgba(250, 204, 21, 0.14), transparent 55%)`,
        }}
      />
      {children}
    </div>
  );
}
