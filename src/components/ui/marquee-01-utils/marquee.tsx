"use client";

import * as React from "react";

export interface MarqueeProps extends React.HTMLAttributes<HTMLDivElement> {
  reverse?: boolean;
  pauseOnHover?: boolean;
  repeat?: number;
  children: React.ReactNode;
}

export function Marquee({
  className = "",
  reverse = false,
  pauseOnHover = true,
  repeat = 4,
  children,
  ...props
}: MarqueeProps) {
  return (
    <div
      {...props}
      className={`group flex overflow-hidden p-1.5 [--duration:38s] [--gap:1rem] [gap:var(--gap)] ${className}`}
    >
      {Array.from({ length: repeat }).map((_, i) => (
        <div
          key={i}
          aria-hidden={i > 0}
          className={`flex shrink-0 justify-around [gap:var(--gap)] ${
            reverse ? "animate-johelo-marquee-reverse" : "animate-johelo-marquee"
          } ${
            pauseOnHover
              ? "group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]"
              : ""
          }`}
        >
          {children}
        </div>
      ))}
    </div>
  );
}

export default Marquee;
