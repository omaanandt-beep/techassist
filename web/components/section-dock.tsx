"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const CHAPTERS = [
  { id: "hero", label: "Check" },
  { id: "highlights", label: "Stats" },
  { id: "challenge", label: "Play" },
  { id: "explore", label: "Lab" },
  { id: "install", label: "Install" },
];

export function SectionDock() {
  const [active, setActive] = useState("hero");
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShow(window.scrollY > 240);
      let current = "hero";
      for (const ch of CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.42) {
            current = ch.id;
          }
        }
      }
      setActive(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!show) return null;

  return (
    <nav
      aria-label="Page sections"
      className="fixed bottom-5 left-1/2 z-40 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-hairline bg-surface/85 p-1.5 shadow-[var(--shadow-card)] backdrop-blur-xl lg:flex"
    >
      {CHAPTERS.map((ch) => {
        const isActive = active === ch.id;
        return (
          <a
            key={ch.id}
            href={`#${ch.id}`}
            className={cn(
              "rounded-full px-3.5 py-1.5 font-mono text-[11px] font-medium transition-all active:scale-95",
              isActive
                ? "bg-accent text-accent-ink shadow-sm"
                : "text-ink-secondary hover:bg-elevated hover:text-ink"
            )}
          >
            {ch.label}
          </a>
        );
      })}
    </nav>
  );
}
