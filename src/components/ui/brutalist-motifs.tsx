"use client";

import type { ReactNode } from "react";

/**
 * Illustrator Free-Transform Bounding Box (8 anchor handles) —
 * directly echoes the Bézier pen-tool handles inside Johelo Studio's JL logo.
 */
export function TransformBox({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`bezier-frame ${className}`}>
      {/* 4 corners */}
      <span className="bezier-handle -top-[5px] -left-[5px]" aria-hidden="true" />
      <span className="bezier-handle -top-[5px] -right-[5px]" aria-hidden="true" />
      <span className="bezier-handle -bottom-[5px] -left-[5px]" aria-hidden="true" />
      <span className="bezier-handle -right-[5px] -bottom-[5px]" aria-hidden="true" />
      {/* 4 midpoints */}
      <span className="bezier-handle -top-[5px] left-1/2 -translate-x-1/2" aria-hidden="true" />
      <span className="bezier-handle -bottom-[5px] left-1/2 -translate-x-1/2" aria-hidden="true" />
      <span className="bezier-handle top-1/2 -left-[5px] -translate-y-1/2" aria-hidden="true" />
      <span className="bezier-handle top-1/2 -right-[5px] -translate-y-1/2" aria-hidden="true" />
      {children}
    </span>
  );
}

/**
 * Geometric triad dingbats (8-point starburst, 4-point sparkle diamond, 4-node vector mark)
 * used as bold graphic punctuation in headers and kinetic chapter tickers.
 */
export function TriadMarks({ className = "h-4 w-auto" }: { className?: string }) {
  return (
    <span className="inline-flex items-center gap-2" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12 0L14.4 7.6L21.6 3.6L16.8 10.4L24 12L16.8 13.6L21.6 20.4L14.4 16.4L12 24L9.6 16.4L2.4 20.4L7.2 13.6L0 12L7.2 10.4L2.4 3.6L9.6 7.6Z" />
      </svg>
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12 1C12.8 8.2 15.8 11.2 23 12C15.8 12.8 12.8 15.8 12 23C11.2 15.8 8.2 12.8 1 12C8.2 11.2 11.2 8.2 12 1Z" />
      </svg>
      <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
        <circle cx="12" cy="6.5" r="4.3" />
        <circle cx="12" cy="17.5" r="4.3" />
        <circle cx="6.5" cy="12" r="4.3" />
        <circle cx="17.5" cy="12" r="4.3" />
      </svg>
    </span>
  );
}

/**
 * High-contrast 42px Brutalist Chapter Ticker Strip separating discipline showcases.
 */
export function ChapterTicker({
  items,
  tone = "dark",
}: {
  items: string[];
  tone?: "dark" | "orange" | "paper";
}) {
  const palette =
    tone === "orange"
      ? "bg-johelo-orange text-johelo-ink border-y border-johelo-ink/20"
      : tone === "paper"
      ? "bg-johelo-paper text-johelo-ink border-y border-johelo-ink/15"
      : "bg-johelo-ink-soft text-johelo-paper border-y border-johelo-paper/14";

  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div className={`w-full overflow-hidden py-2.5 select-none ${palette}`} aria-hidden="true">
      <div className="animate-brutal-ticker flex w-max items-center gap-7 pr-7">
        {repeated.map((label, i) => (
          <div key={`${label}-${i}`} className="flex shrink-0 items-center gap-7">
            <span className="font-display text-[13px] font-extrabold tracking-[0.06em] uppercase sm:text-[14px]">
              {label}
            </span>
            <TriadMarks className="h-3.5 w-3.5 opacity-85" />
          </div>
        ))}
      </div>
    </div>
  );
}
