"use client";

import { useEffect } from "react";

/**
 * Zero-re-render 60fps cursor spotlight tracker for `.spotlight-card` elements.
 * Updates CSS custom properties `--mx` / `--my` directly on the hovered card.
 */
export function SpotlightTracker() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const onMove = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(".spotlight-card") as HTMLElement | null;
      if (!target) return;
      const rect = target.getBoundingClientRect();
      target.style.setProperty("--mx", `${(e.clientX - rect.left).toFixed(1)}px`);
      target.style.setProperty("--my", `${(e.clientY - rect.top).toFixed(1)}px`);
    };

    const attach = () => {
      document.addEventListener("pointermove", onMove, { passive: true });
    };
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    let idleId: number | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    if (typeof win.requestIdleCallback === "function") {
      idleId = win.requestIdleCallback(attach, { timeout: 3000 });
    } else {
      timer = setTimeout(attach, 1500);
    }
    return () => {
      if (idleId !== null && typeof win.cancelIdleCallback === "function") {
        win.cancelIdleCallback(idleId);
      }
      if (timer) clearTimeout(timer);
      document.removeEventListener("pointermove", onMove);
    };
  }, []);

  return null;
}
