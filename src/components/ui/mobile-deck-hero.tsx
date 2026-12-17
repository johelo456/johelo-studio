"use client";

import * as React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { SiteHeader } from "./johelo-kinetic-hero";
import { TransformBox } from "./brutalist-motifs";
import { CATEGORY_LABELS, parseVideoUrl } from "@/lib/i18n";
import type { Lang, ProjectCategory, ProjectItem, SiteSettings } from "@/lib/types";

export interface MobileDeckHeroProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  settings: SiteSettings;
  projects: ProjectItem[];
  onInspectProject: (project: ProjectItem) => void;
  onOpenReels: (project: ProjectItem) => void;
  onJumpToGallery: () => void;
  reducedMotion?: boolean;
}

const CATEGORY_GLOW: Record<ProjectCategory, string> = {
  video: "rgba(255, 106, 0, 0.34)",
  web: "rgba(245, 239, 228, 0.22)",
  identity: "rgba(25, 195, 125, 0.26)",
  packaging: "rgba(255, 206, 59, 0.28)",
};

function circularDelta(idx: number, active: number, len: number): number {
  let d = idx - active;
  if (d > len / 2) d -= len;
  if (d < -len / 2) d += len;
  return d;
}

/**
 * Mobile Option A Hero (`md:hidden` ONLY — PC desktop hero stays untouched!):
 * - Compact 52px top bar (Logo + ES/EN + Reunirnos; nav moved to Bottom Thumb Dock).
 * - Subtle organic dark shader-grain ambient backdrop that shifts hue per active project.
 * - Tight 2-line brutalist Unbounded headline + orange Illustrator TransformBox.
 * - Anamorphic Aperture Opening (Melius kinetic bloom) into a 3D Fanned Tactile Project Deck
 *   (Vinyl Stack Zeigarnik peek + Eyewear 3D deck) with 1:1 finger swipe, haptic tap feedback,
 *   and instant launch into Fullscreen Reels Viewer or Project Bottom Sheet.
 */
export function MobileDeckHero({
  lang,
  onToggleLang,
  settings,
  projects,
  onInspectProject,
  onOpenReels,
  onJumpToGallery,
  reducedMotion = false,
}: MobileDeckHeroProps) {
  const isEs = lang === "es";

  // Curate a dynamic mix of video, web, identity, and packaging for the mobile hero deck (max 8)
  const deck = useMemo(() => {
    const base = projects.filter((p) => p.show_in_hero !== 0);
    const pool = base.length >= 4 ? base : projects;
    // Order so first 4 immediately showcase variety: Video -> Web -> Merch/Packaging -> Video/Identity
    const picked: ProjectItem[] = [];
    const byCat = {
      video: pool.filter((p) => p.category === "video"),
      web: pool.filter((p) => p.category === "web"),
      packaging: pool.filter((p) => p.category === "packaging"),
      identity: pool.filter((p) => p.category === "identity"),
    };
    const roundRobin: ProjectCategory[] = ["video", "web", "packaging", "video", "identity", "video", "web", "packaging"];
    const cursors: Record<ProjectCategory, number> = { video: 0, web: 0, packaging: 0, identity: 0 };
    for (const cat of roundRobin) {
      const list = byCat[cat];
      if (cursors[cat] < list.length) {
        const candidate = list[cursors[cat]++];
        if (!picked.some((x) => x.id === candidate.id)) picked.push(candidate);
      }
    }
    for (const p of pool) {
      if (picked.length >= 8) break;
      if (!picked.some((x) => x.id === p.id)) picked.push(p);
    }
    return picked.slice(0, 8);
  }, [projects]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; t: number; lockedAxis: "x" | "y" | null } | null>(null);
  const didSwipeRef = useRef(false);

  const count = deck.length;
  const activeProject = deck[activeIdx] ?? deck[0];

  const nudgeHaptic = useCallback(() => {
    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(8);
      }
    } catch {
      // ignore unsupported devices
    }
  }, []);

  const step = useCallback(
    (delta: number) => {
      if (count < 2) return;
      setActiveIdx((prev) => (prev + delta + count) % count);
      setHasInteracted(true);
      nudgeHaptic();
    },
    [count, nudgeHaptic]
  );

  // Subtle curiosity auto-peek once after 3.2s if user hasn't touched yet (stops forever once touched)
  useEffect(() => {
    if (reducedMotion || hasInteracted || count < 2) return;
    const id = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % count);
    }, 3400);
    return () => window.clearInterval(id);
  }, [reducedMotion, hasInteracted, count]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    didSwipeRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY, t: performance.now(), lockedAxis: null };
    setIsDragging(true);
    setHasInteracted(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    if (!start.lockedAxis) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
        start.lockedAxis = "x";
      } else if (Math.abs(dy) > 10) {
        start.lockedAxis = "y";
        dragStartRef.current = null;
        setIsDragging(false);
        setDragX(0);
        return;
      }
    }

    if (start.lockedAxis === "x") {
      didSwipeRef.current = true;
      setDragX(Math.max(-160, Math.min(160, dx)));
    }
  };

  const handlePointerEnd = () => {
    const start = dragStartRef.current;
    if (!start) return;
    const elapsed = Math.max(1, performance.now() - start.t);
    const velocity = Math.abs(dragX) / elapsed; // px/ms

    if (dragX <= -44 || (dragX < -22 && velocity > 0.35)) {
      step(1);
    } else if (dragX >= 44 || (dragX > 22 && velocity > 0.35)) {
      step(-1);
    }

    dragStartRef.current = null;
    setIsDragging(false);
    setDragX(0);
  };

  const handleCardTap = (proj: ProjectItem, relDelta: number) => {
    if (didSwipeRef.current) return;
    setHasInteracted(true);
    if (relDelta !== 0) {
      step(relDelta > 0 ? 1 : -1);
      return;
    }
    const parsed = parseVideoUrl(proj.video_url);
    if (parsed && proj.video_aspect === "9:16") {
      onOpenReels(proj);
    } else {
      onInspectProject(proj);
    }
  };

  const headlineTop = isEs ? settings.hero_greeting_es : settings.hero_greeting_en;
  const headlineAccent = isEs ? settings.hero_name : "Know how to invest.";
  const activeGlow = activeProject ? CATEGORY_GLOW[activeProject.category] : CATEGORY_GLOW.video;

  return (
    <section className="bg-workbench-dark relative flex min-h-[calc(100svh-8px)] w-full flex-col overflow-x-clip bg-johelo-ink text-johelo-paper md:hidden">
      {/* Organic GPU-light living ambient glow reacting to active project category */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute top-[38%] left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[78px] transition-colors duration-700"
          style={{ background: activeGlow }}
        />
        <div
          className="absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              "radial-gradient(rgba(245,239,228,0.28) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
      </div>

      {/* Slim 52px App Header (without duplicate top nav row) */}
      <SiteHeader
        lang={lang}
        onToggleLang={onToggleLang}
        brand={settings.brand_name}
        activePath="/"
        theme="dark"
      />

      {/* Main Mobile Hero Stage (100% above the fold) */}
      <div className="relative z-10 flex flex-1 flex-col justify-between px-4 pt-3 pb-24">
        {/* Top Tight Brutalist Headline */}
        <div className="text-center">
          <div className="font-mono-tech mb-2.5 inline-flex items-center gap-2 text-[10.5px] font-medium text-johelo-paper/55">
            <span className="h-1.5 w-1.5 rounded-full bg-johelo-orange" />
            <span>Bucaramanga · Colombia · 2026</span>
          </div>

          <h1
            className="font-display m-0 mx-auto max-w-full px-1 text-[clamp(1.18rem,5.1vw,1.62rem)] leading-[1.1] font-black tracking-[-0.03em] text-johelo-paper uppercase"
            style={{ overflowWrap: "break-word" }}
          >
            <span className="block">{headlineTop}</span>
            <span className="mt-2.5 block">
              <TransformBox className="text-johelo-orange">{headlineAccent}</TransformBox>
            </span>
          </h1>
        </div>

        {/* Centerpiece: Anamorphic Aperture Opening -> 3D Fanned Tactile Project Deck */}
        <motion.div
          initial={
            reducedMotion
              ? { opacity: 1, scaleY: 1, scaleX: 1 }
              : { opacity: 0.35, scaleY: 0.16, scaleX: 0.9 }
          }
          animate={{ opacity: 1, scaleY: 1, scaleX: 1 }}
          transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
          className="relative my-3 flex flex-col items-center"
        >
          {/* Touch-draggable 3D deck viewport */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{ touchAction: "pan-y" }}
            className="relative flex h-[min(50svh,392px)] w-full select-none items-center justify-center"
          >
            {deck.map((proj, idx) => {
              const rel = circularDelta(idx, activeIdx, count);
              if (Math.abs(rel) > 2) return null;

              const isCenter = rel === 0;
              const dragNorm = dragX / 150; // -1..1
              const effectiveRel = rel + dragNorm * 0.65;
              const absRel = Math.abs(effectiveRel);

              const translateX = effectiveRel * 54; // % of card width — leaves unmistakable Zeigarnik peek!
              const translateY = absRel * 14;
              const rotateDeg = effectiveRel * 7.5;
              const scale = Math.max(0.72, 1 - absRel * 0.14);
              const opacity = Math.max(0.24, 1 - absRel * 0.34);
              const zIndex = 30 - Math.round(absRel * 10);

              const title = isEs ? proj.title_es : proj.title_en;
              const catLabel = CATEGORY_LABELS[lang][proj.category];
              const hasVideo = Boolean(parseVideoUrl(proj.video_url));

              return (
                <div
                  key={proj.id}
                  onClick={() => handleCardTap(proj, rel)}
                  role="button"
                  tabIndex={isCenter ? 0 : -1}
                  aria-label={
                    isCenter
                      ? `${isEs ? "Abrir" : "Open"} ${title}`
                      : `${isEs ? "Ver" : "Focus"} ${title}`
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleCardTap(proj, rel);
                    }
                  }}
                  style={{
                    transform: `translate3d(${translateX}%, ${translateY}px, 0) rotate(${rotateDeg}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                    transition: isDragging
                      ? "none"
                      : "transform 460ms cubic-bezier(0.16, 1, 0.3, 1), opacity 360ms ease",
                  }}
                  className={`absolute aspect-[3/4] w-[66vw] max-w-[268px] cursor-pointer overflow-hidden rounded-[22px] border bg-johelo-ink-soft shadow-[0_26px_54px_-18px_rgba(0,0,0,0.9)] focus-visible:outline-2 focus-visible:outline-johelo-orange ${
                    isCenter
                      ? "border-johelo-orange/75 ring-1 ring-johelo-orange/35"
                      : "border-johelo-paper/16"
                  }`}
                >
                  <img
                    src={proj.cover_image_sm || proj.cover_image}
                    srcSet={`${proj.cover_image_sm} 540w, ${proj.cover_image} 1080w`}
                    sizes="70vw"
                    alt={title}
                    draggable={false}
                    fetchPriority={idx === 0 ? "high" : "auto"}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />

                  {/* Subtle protective dark gradient for brutalist card typography */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-johelo-ink via-johelo-ink/25 to-johelo-ink/35"
                  />

                  {/* Top format badge */}
                  <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
                    <span className="font-mono-tech rounded-full bg-johelo-ink/82 px-2.5 py-1 text-[10px] font-bold text-johelo-paper backdrop-blur-md">
                      {hasVideo && proj.video_aspect === "9:16" ? "Reel 9:16" : catLabel}
                    </span>
                    {isCenter && (
                      <span className="font-mono-tech rounded-full bg-johelo-orange px-2 py-0.5 text-[10px] font-black text-johelo-ink">
                        {String(idx + 1).padStart(2, "0")}/{String(count).padStart(2, "0")}
                      </span>
                    )}
                  </div>

                  {/* Center Play Indicator on Active Video Cards */}
                  {isCenter && hasVideo && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center"
                    >
                      <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-johelo-orange/95 text-johelo-ink shadow-[0_12px_32px_rgba(255,106,0,0.45)]">
                        <Play className="ml-0.5 h-5 w-5 fill-current" />
                      </span>
                    </div>
                  )}

                  {/* Bottom Brutalist Card Title + Tap Cue */}
                  <div className="pointer-events-none absolute right-3.5 bottom-3.5 left-3.5">
                    <p className="font-mono-tech m-0 truncate text-[10.5px] font-semibold text-johelo-orange">
                      {proj.client_name}
                    </p>
                    <h2 className="font-display m-0 mt-0.5 line-clamp-2 text-[15px] leading-[1.15] font-black tracking-[-0.02em] text-johelo-paper uppercase">
                      {title}
                    </h2>
                    {isCenter && (
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-johelo-paper/80">
                        <span>
                          {hasVideo
                            ? isEs
                              ? "Toca para reproducir"
                              : "Tap to play"
                            : isEs
                            ? "Toca para ver el caso"
                            : "Tap to inspect"}
                        </span>
                        <ArrowUpRight className="h-3 w-3 text-johelo-orange" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Tactile Swipe Controls + Progress Dots */}
          <div className="mt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label={isEs ? "Proyecto anterior" : "Previous project"}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-johelo-paper/18 bg-johelo-ink-soft/85 text-johelo-paper transition-colors active:bg-johelo-orange active:text-johelo-ink"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex flex-col items-center gap-1">
              <span className="font-mono-tech text-[10.5px] font-bold text-johelo-paper/68">
                {isEs ? "Desliza o toca" : "Swipe or tap"} ·{" "}
                <strong className="text-johelo-orange">
                  {String(activeIdx + 1).padStart(2, "0")}/{String(count).padStart(2, "0")}
                </strong>
              </span>
              <div className="flex items-center gap-1.5">
                {deck.map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    aria-label={`${isEs ? "Ir a proyecto" : "Go to project"} ${i + 1}`}
                    onClick={() => {
                      setActiveIdx(i);
                      setHasInteracted(true);
                      nudgeHaptic();
                    }}
                    className={`h-1.5 cursor-pointer rounded-full border-0 p-0 transition-transform ${
                      i === activeIdx
                        ? "w-5 bg-johelo-orange"
                        : "w-1.5 bg-johelo-paper/28"
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => step(1)}
              aria-label={isEs ? "Siguiente proyecto" : "Next project"}
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-johelo-paper/18 bg-johelo-ink-soft/85 text-johelo-paper transition-colors active:bg-johelo-orange active:text-johelo-ink"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </motion.div>

        {/* Bottom Compact Action Strip (Direct path to Full Gallery or Plans) */}
        <div className="flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onJumpToGallery}
            className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-johelo-paper/20 bg-johelo-ink-soft/90 px-4 text-[13px] font-bold text-johelo-paper transition-colors active:border-johelo-orange"
          >
            <span>{isEs ? `Ver galería (${projects.length})` : `Explore gallery (${projects.length})`}</span>
            <ArrowDown className="h-3.5 w-3.5 text-johelo-orange" aria-hidden="true" />
          </button>

          <a
            href="/planes"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-johelo-orange px-4 text-[13px] font-bold whitespace-nowrap text-johelo-ink no-underline active:opacity-90"
          >
            <span>{isEs ? "Planes" : "Plans"}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

export default MobileDeckHero;
