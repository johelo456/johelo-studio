"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowUpRight, ChevronLeft, ChevronRight, Layers, Play } from "lucide-react";
import { SiteHeader } from "./johelo-kinetic-hero";
import { TransformBox } from "./brutalist-motifs";
import {
  CircularGallery,
  type CircularGalleryHandle,
  type CircularGalleryItem,
} from "./circular-gallery";
import { CATEGORY_LABELS, parseVideoUrl } from "@/lib/i18n";
import { prewarmVideo } from "@/lib/video-prewarm";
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

/**
 * Perfected Mobile Hero (`md:hidden` ONLY — PC desktop hero stays untouched!):
 * - Powered by React Bits WebGL2 <CircularGallery /> (arched 3D circular curve, GPU wave ripples,
 *   SDF rounded corners, edge feathering, inertia & snap), with seamless accessible fallback.
 * - Anamorphic aperture opening on load + Apple iOS 16 frosted-glass active project HUD card
 *   showing exact title, media count/type, and 1-tap Play/Inspect launch.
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
  const galleryRef = useRef<CircularGalleryHandle>(null);

  const deck = useMemo(() => {
    const base = projects.filter((p) => p.show_in_hero !== 0);
    const pool = base.length >= 4 ? base : projects;
    const picked: ProjectItem[] = [];
    const byCat = {
      video: pool.filter((p) => p.category === "video"),
      web: pool.filter((p) => p.category === "web"),
      packaging: pool.filter((p) => p.category === "packaging"),
      identity: pool.filter((p) => p.category === "identity"),
    };
    const roundRobin: ProjectCategory[] = [
      "video",
      "web",
      "packaging",
      "video",
      "identity",
      "video",
      "web",
      "packaging",
      "identity",
    ];
    const cursors: Record<ProjectCategory, number> = { video: 0, web: 0, packaging: 0, identity: 0 };
    for (const cat of roundRobin) {
      const list = byCat[cat];
      if (cursors[cat] < list.length) {
        const candidate = list[cursors[cat]++];
        if (!picked.some((x) => x.id === candidate.id)) picked.push(candidate);
      }
    }
    for (const p of pool) {
      if (picked.length >= 9) break;
      if (!picked.some((x) => x.id === p.id)) picked.push(p);
    }
    return picked.slice(0, 9);
  }, [projects]);

  const galleryItems = useMemo<CircularGalleryItem[]>(
    () =>
      deck.map((p) => ({
        id: p.id,
        image: p.cover_image_sm || p.cover_image,
        text: isEs ? p.title_es : p.title_en,
        alt: isEs ? p.title_es : p.title_en,
      })),
    [deck, isEs]
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const [glUnsupported, setGlUnsupported] = useState(false);

  const count = deck.length;
  const activeProject = deck[activeIdx % Math.max(1, count)] ?? deck[0];

  useEffect(() => {
    if (activeProject?.video_url) {
      void prewarmVideo(activeProject.video_url, { includeFirstChunk: false });
    }
  }, [activeProject?.video_url]);

  const openProject = useCallback(
    (proj: ProjectItem) => {
      const parsed = parseVideoUrl(proj.video_url);
      if (parsed && proj.video_aspect === "9:16") {
        onOpenReels(proj);
      } else {
        onInspectProject(proj);
      }
    },
    [onOpenReels, onInspectProject]
  );

  const handleStep = (delta: number) => {
    if (count < 2) return;
    if (glUnsupported || reducedMotion) {
      setActiveIdx((prev) => (prev + delta + count) % count);
    } else {
      galleryRef.current?.step(delta);
    }
    try {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(7);
    } catch {
      // ignore
    }
  };

  const headlineTop = isEs ? settings.hero_greeting_es : settings.hero_greeting_en;
  const headlineAccent = isEs ? settings.hero_name : "Know how to invest.";
  const activeGlow = activeProject ? CATEGORY_GLOW[activeProject.category] : CATEGORY_GLOW.video;
  const activeTitle = activeProject
    ? isEs
      ? activeProject.title_es
      : activeProject.title_en
    : "";
  const activeHasVideo = Boolean(activeProject && parseVideoUrl(activeProject.video_url));
  const activeBoardCount = activeProject?.gallery_images?.length || 0;

  return (
    <section className="bg-workbench-dark relative flex min-h-[calc(100svh-4px)] w-full flex-col overflow-x-clip bg-johelo-ink text-johelo-paper md:hidden">
      {/* Organic GPU-light living ambient glow shifting with active project */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute top-[40%] left-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[82px] transition-colors duration-700"
          style={{ background: activeGlow }}
        />
        <div
          className="absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage: "radial-gradient(rgba(245,239,228,0.28) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
      </div>

      {/* Slim 52px Mobile Header */}
      <SiteHeader
        lang={lang}
        onToggleLang={onToggleLang}
        brand={settings.brand_name}
        activePath="/"
        theme="dark"
      />

      {/* Main Mobile Hero Stage (100% above the fold) */}
      <div className="relative z-10 flex flex-1 flex-col justify-between pt-2.5 pb-24">
        {/* Tight Brutalist Headline */}
        <div className="px-4 text-center">
          <div className="font-mono-tech mb-2 inline-flex items-center gap-2 text-[10.5px] font-medium text-johelo-paper/55">
            <span className="h-1.5 w-1.5 rounded-full bg-johelo-orange" />
            <span>Bucaramanga · Colombia · 2026</span>
          </div>

          <h1
            className="font-display m-0 mx-auto max-w-full px-1 text-[clamp(1.16rem,5vw,1.58rem)] leading-[1.1] font-black tracking-[-0.03em] text-johelo-paper uppercase"
            style={{ overflowWrap: "break-word" }}
          >
            <span className="block">{headlineTop}</span>
            <span className="mt-2 block">
              <TransformBox className="text-johelo-orange">{headlineAccent}</TransformBox>
            </span>
          </h1>
        </div>

        {/* Centerpiece: WebGL2 Arched CircularGallery (Anamorphic Opening) */}
        <motion.div
          initial={
            reducedMotion
              ? { opacity: 1, scaleY: 1, scaleX: 1 }
              : { opacity: 0.4, scaleY: 0.18, scaleX: 0.92 }
          }
          animate={{ opacity: 1, scaleY: 1, scaleX: 1 }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          className="relative my-1 h-[min(45svh,350px)] w-full"
        >
          {!glUnsupported && !reducedMotion && galleryItems.length > 0 ? (
            <CircularGallery
              ref={galleryRef}
              items={galleryItems}
              bend={2.2}
              wave={0.95}
              itemSize={1.08}
              itemAspect={0.74}
              gap={0.18}
              borderRadius={0.075}
              fadeEdges={0.14}
              shadow={0.34}
              scrollSpeed={2.1}
              scrollEase={0.065}
              snap
              autoScroll={0.28}
              showTitles={false}
              openOnClick={false}
              intro
              textColor="#f5efe4"
              onActiveChange={(idx) => setActiveIdx(idx)}
              onItemClick={(_item, idx, isAlreadyActive) => {
                const target = deck[idx];
                if (!target) return;
                if (isAlreadyActive) {
                  openProject(target);
                } else {
                  setActiveIdx(idx);
                }
              }}
              onUnsupported={() => setGlUnsupported(true)}
            />
          ) : (
            activeProject && (
              <div className="flex h-full items-center justify-center px-6">
                <button
                  type="button"
                  onClick={() => openProject(activeProject)}
                  className="relative aspect-[3/4] h-full max-w-[260px] cursor-pointer overflow-hidden rounded-[22px] border border-johelo-orange/75 bg-johelo-ink-soft p-0 shadow-2xl"
                >
                  <img
                    src={activeProject.cover_image_sm || activeProject.cover_image}
                    alt={activeTitle}
                    className="h-full w-full object-cover"
                  />
                </button>
              </div>
            )
          )}
        </motion.div>

        {/* Apple iOS 16 Frosted-Glass Active Project HUD + Swipe Controls */}
        <div className="space-y-2.5 px-4">
          {activeProject && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label={isEs ? "Proyecto anterior" : "Previous project"}
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/14 bg-johelo-ink-soft/75 text-johelo-paper backdrop-blur-xl active:bg-johelo-orange active:text-johelo-ink"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onPointerDown={() => {
                  if (activeProject.video_url) void prewarmVideo(activeProject.video_url);
                }}
                onClick={() => openProject(activeProject)}
                className="flex min-h-[58px] min-w-0 flex-1 cursor-pointer items-center justify-between gap-2.5 rounded-[20px] border border-white/15 bg-johelo-ink-soft/78 px-3.5 py-2 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_12px_30px_-10px_rgba(0,0,0,0.8)] backdrop-blur-2xl backdrop-saturate-150 transition-colors active:border-johelo-orange"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tech text-[10px] font-bold text-johelo-orange">
                      {String((activeIdx % Math.max(1, count)) + 1).padStart(2, "0")}/
                      {String(count).padStart(2, "0")}
                    </span>
                    <span className="text-[10px] text-johelo-paper/40">·</span>
                    <span className="font-mono-tech truncate text-[10px] font-semibold text-johelo-paper/68">
                      {CATEGORY_LABELS[lang][activeProject.category]}
                    </span>
                    {activeBoardCount > 1 && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-johelo-paper/85">
                        <Layers className="h-2.5 w-2.5" aria-hidden="true" />
                        {activeBoardCount}
                      </span>
                    )}
                  </div>
                  <p className="m-0 mt-0.5 truncate text-[13.5px] font-bold tracking-[-0.015em] text-johelo-paper">
                    {activeTitle}
                  </p>
                </div>

                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-johelo-orange text-johelo-ink shadow-md">
                  {activeHasVideo ? (
                    <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label={isEs ? "Siguiente proyecto" : "Next project"}
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/14 bg-johelo-ink-soft/75 text-johelo-paper backdrop-blur-xl active:bg-johelo-orange active:text-johelo-ink"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Compact Action Strip */}
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={onJumpToGallery}
              className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/16 bg-johelo-ink-soft/75 px-4 text-[12.5px] font-bold text-johelo-paper backdrop-blur-xl transition-colors active:border-johelo-orange"
            >
              <span>
                {isEs ? `Ver galería (${projects.length})` : `Explore gallery (${projects.length})`}
              </span>
              <ArrowDown className="h-3.5 w-3.5 text-johelo-orange" aria-hidden="true" />
            </button>

            <a
              href="/planes"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-johelo-orange px-4 text-[12.5px] font-bold whitespace-nowrap text-johelo-ink no-underline active:opacity-90"
            >
              <span>{isEs ? "Planes" : "Plans"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default MobileDeckHero;
