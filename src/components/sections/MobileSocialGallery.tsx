"use client";

import * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  Check,
  ChevronsUpDown,
  ExternalLink,
  Film,
  Globe,
  Images,
  Info,
  LayoutGrid,
  Palette,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { ChapterTicker } from "@/components/ui/brutalist-motifs";
import { InstantVideo } from "@/components/ui/instant-video";
import { CATEGORY_LABELS, getPublishedLinkLabel, parseVideoUrl } from "@/lib/i18n";
import { prewarmVideo } from "@/lib/video-prewarm";
import type { Lang, ProjectItem } from "@/lib/types";

type MobileGalleryTab = "all" | "reels" | "web" | "design";

export interface MobileSocialGalleryProps {
  projects: ProjectItem[];
  lang: Lang;
  onInspectProject: (project: ProjectItem) => void;
  onOpenReels: (project: ProjectItem) => void;
}

/**
 * Mobile Social Gallery (`md:hidden` ONLY — desktop DisciplineChapters stays untouched!):
 * - Instagram / Behance App style sticky tab bar: Todo · Reels · Web · Diseño.
 * - Tight 2-column grid (9:16 on Reels tab, 4:5 editorial cards on Todo/Web/Diseño).
 * - Zero text bloat: scans all real studio work in seconds; 1 tap opens Fullscreen Reels Viewer or Bottom Sheet.
 */
export function MobileSocialGallery({
  projects,
  lang,
  onInspectProject,
  onOpenReels,
}: MobileSocialGalleryProps) {
  const isEs = lang === "es";
  const [activeTab, setActiveTab] = useState<MobileGalleryTab>("all");

  const counts = useMemo(() => {
    const reels = projects.filter((p) => p.category === "video" || Boolean(parseVideoUrl(p.video_url) && p.video_aspect === "9:16"));
    const web = projects.filter((p) => p.category === "web");
    const design = projects.filter((p) => p.category === "identity" || p.category === "packaging");
    return { all: projects.length, reels: reels.length, web: web.length, design: design.length };
  }, [projects]);

  const filtered = useMemo(() => {
    if (activeTab === "reels") {
      return projects.filter(
        (p) => p.category === "video" || Boolean(parseVideoUrl(p.video_url) && p.video_aspect === "9:16")
      );
    }
    if (activeTab === "web") return projects.filter((p) => p.category === "web");
    if (activeTab === "design") {
      return projects.filter((p) => p.category === "identity" || p.category === "packaging");
    }
    return projects;
  }, [projects, activeTab]);

  const tabs: { id: MobileGalleryTab; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "all", label: isEs ? "Todo" : "All", count: counts.all, icon: LayoutGrid },
    { id: "reels", label: "Reels", count: counts.reels, icon: Film },
    { id: "web", label: "Web", count: counts.web, icon: Globe },
    { id: "design", label: isEs ? "Diseño" : "Design", count: counts.design, icon: Palette },
  ];

  const handleTileTap = (proj: ProjectItem) => {
    const parsed = parseVideoUrl(proj.video_url);
    if (parsed && (proj.video_aspect === "9:16" || activeTab === "reels")) {
      onOpenReels(proj);
      return;
    }
    onInspectProject(proj);
  };

  return (
    <section id="galeria-movil" className="w-full md:hidden">
      <ChapterTicker
        items={
          isEs
            ? ["PORTAFOLIO REAL", "REELS 9:16", "WEB B2B & TIENDAS", "IDENTIDAD & TEXTIL"]
            : ["REAL PORTFOLIO", "9:16 REELS", "B2B WEB & STORES", "BRAND & PRINT"]
        }
        tone="orange"
      />

      {/* Light Paper Surface preserving Johelo Dark -> Light -> Dark visual rhythm */}
      <div className="bg-paper-grid w-full bg-johelo-paper pb-10 text-johelo-ink">
        {/* Compact Editorial Header */}
        <div className="px-4 pt-6 pb-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display m-0 text-[1.65rem] leading-[1.02] font-black tracking-[-0.03em] text-johelo-ink uppercase">
                {isEs ? "GALERÍA REAL." : "REAL WORK."}
              </h2>
              <p className="m-0 mt-1 text-[12.5px] font-medium text-johelo-ink/65">
                {isEs
                  ? "Toca un reel para deslizarlo en pantalla completa."
                  : "Tap any reel to swipe fullscreen or inspect a case."}
              </p>
            </div>
            <span className="font-mono-tech shrink-0 rounded-full border border-johelo-ink/16 bg-johelo-paper px-2.5 py-1 text-[11px] font-bold text-johelo-ink">
              {projects.length} {isEs ? "piezas" : "works"}
            </span>
          </div>
        </div>

        {/* Sticky iOS 16–Inspired Segmented Picker (Johelo Paper + Obsidian Ink) */}
        <div className="sticky top-0 z-20 border-y border-johelo-ink/10 bg-johelo-paper/90 px-3 py-2 backdrop-blur-xl backdrop-saturate-150">
          <div
            role="tablist"
            aria-label={isEs ? "Filtrar galería por disciplina" : "Filter gallery by discipline"}
            className="grid grid-cols-4 items-center rounded-[13px] bg-johelo-ink/[0.08] p-[3px] shadow-[inset_0_1px_2px_rgba(14,12,10,0.08)]"
          >
            {tabs.map((tab, i) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              const nextActive = i < tabs.length - 1 && activeTab === tabs[i + 1]?.id;
              const showDivider = i < tabs.length - 1 && !active && !nextActive;

              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex min-h-[40px] cursor-pointer items-center justify-center gap-1 rounded-[10px] border-0 bg-transparent px-1 py-1.5 text-[11px] font-bold tracking-[-0.01em] transition-colors focus-visible:outline-2 focus-visible:outline-johelo-orange ${
                    active ? "text-johelo-ink" : "text-johelo-ink/60 active:text-johelo-ink"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="johelo-mobile-gallery-segment"
                      transition={{ type: "spring", stiffness: 520, damping: 38, mass: 0.7 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[10px] bg-johelo-paper shadow-[0_2px_7px_rgba(14,12,10,0.14),0_0_0_0.5px_rgba(14,12,10,0.07)]"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? "text-johelo-orange-deep" : "text-johelo-ink/50"
                      }`}
                      aria-hidden="true"
                    />
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono-tech text-[9.5px] font-bold tabular-nums ${
                        active ? "text-johelo-orange-deep" : "text-johelo-ink/40"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </span>
                  {showDivider && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-2.5 right-0 bottom-2.5 w-px bg-johelo-ink/14"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tight 2-Column Mobile Gallery Grid */}
        <div className="grid grid-cols-2 gap-2 px-2.5 pt-3">
          {filtered.map((proj) => {
            const title = isEs ? proj.title_es : proj.title_en;
            const parsed = parseVideoUrl(proj.video_url);
            const isReelCard = activeTab === "reels" || (Boolean(parsed) && proj.video_aspect === "9:16");
            const catShort =
              proj.category === "video"
                ? "REEL"
                : proj.category === "web"
                ? "WEB"
                : proj.category === "packaging"
                ? isEs
                  ? "IMPRESO"
                  : "PRINT"
                : isEs
                ? "MARCA"
                : "BRAND";

            return (
              <button
                key={proj.id}
                type="button"
                onPointerDown={() => {
                  if (proj.video_url) void prewarmVideo(proj.video_url);
                }}
                onMouseEnter={() => {
                  if (proj.video_url) void prewarmVideo(proj.video_url, { includeFirstChunk: false });
                }}
                onClick={() => handleTileTap(proj)}
                aria-label={`${isEs ? "Ver" : "Open"} ${title}`}
                className={`group relative block w-full cursor-pointer overflow-hidden rounded-[16px] border border-johelo-ink/14 bg-johelo-ink p-0 text-left focus-visible:outline-2 focus-visible:outline-johelo-orange ${
                  activeTab === "reels" ? "aspect-[9/16]" : "aspect-[4/5]"
                }`}
              >
                <img
                  src={proj.cover_image_sm || proj.cover_image}
                  srcSet={`${proj.cover_image_sm} 540w, ${proj.cover_image} 1080w`}
                  sizes="48vw"
                  alt={title}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-active:scale-[1.03]"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-johelo-ink/92 via-johelo-ink/18 to-johelo-ink/25"
                />

                {/* Top pill + multi-image count or video play dot */}
                <div className="pointer-events-none absolute top-2 right-2 left-2 flex items-center justify-between gap-1">
                  <span className="font-mono-tech rounded bg-johelo-ink/82 px-1.5 py-0.5 text-[9.5px] font-bold text-johelo-paper backdrop-blur-sm">
                    {catShort}
                  </span>
                  {parsed ? (
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-johelo-orange text-johelo-ink shadow-md">
                      <Play className="ml-0.5 h-3 w-3 fill-current" />
                    </span>
                  ) : proj.gallery_images && proj.gallery_images.length > 1 ? (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-johelo-ink/82 px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-johelo-paper backdrop-blur-sm">
                      <Images className="h-2.5 w-2.5 text-johelo-orange" />
                      {proj.gallery_images.length}
                    </span>
                  ) : null}
                </div>

                {/* Bottom minimal title & client */}
                <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5">
                  <p className="font-mono-tech m-0 truncate text-[9.5px] font-semibold text-johelo-orange">
                    {proj.client_name}
                  </p>
                  <h3 className="m-0 mt-0.5 line-clamp-2 text-[12.5px] leading-tight font-bold text-johelo-paper">
                    {title}
                  </h3>
                  {isReelCard && activeTab !== "reels" && (
                    <span className="mt-1 inline-block text-[9.5px] font-semibold text-johelo-paper/68">
                      {isEs ? "Toca para reproducir" : "Tap to play"}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Clean Action Strip right under Gallery */}
        <div className="mt-5 flex items-center justify-center gap-2.5 px-3">
          <a
            href="/planes"
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-full border border-johelo-ink/22 bg-johelo-paper px-4 text-[13px] font-bold text-johelo-ink no-underline"
          >
            <span>{isEs ? "Ver planes" : "See plans"}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <a
            href="/agendar"
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-full bg-johelo-orange px-4 text-[13px] font-bold text-johelo-ink no-underline"
          >
            <span>{isEs ? "Cotizar proyecto" : "Book a call"}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// Fullscreen Vertical TikTok/Instagram Reels Swipe Viewer
// ============================================================================

export interface MobileReelsViewerProps {
  reels: ProjectItem[];
  initialProjectId: string | null;
  lang: Lang;
  onClose: () => void;
  onInspectDetails: (project: ProjectItem) => void;
}

export function MobileReelsViewer({
  reels,
  initialProjectId,
  lang,
  onClose,
  onInspectDetails,
}: MobileReelsViewerProps) {
  const isEs = lang === "es";
  const scrollerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const initialIdx = useMemo(() => {
    if (!initialProjectId) return 0;
    const found = reels.findIndex((r) => r.id === initialProjectId);
    return found >= 0 ? found : 0;
  }, [reels, initialProjectId]);

  const [activeIdx, setActiveIdx] = useState(initialIdx);
  const [muted, setMuted] = useState(false);
  const [pausedId, setPausedId] = useState<string | null>(null);
  const [hasSwiped, setHasSwiped] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const isOpen = Boolean(initialProjectId) && reels.length > 0;

  // Lock background page scroll + jump instantly to the tapped reel
  useEffect(() => {
    if (!isOpen) return;
    setActiveIdx(initialIdx);
    setPausedId(null);
    setHasSwiped(false);
    setMuted(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const el = scrollerRef.current;
    if (el) {
      requestAnimationFrame(() => {
        el.scrollTo({ top: initialIdx * el.clientHeight, behavior: "instant" as ScrollBehavior });
      });
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, initialIdx, onClose]);

  // Track active centered slide using IntersectionObserver
  useEffect(() => {
    if (!isOpen || !scrollerRef.current) return;
    const container = scrollerRef.current;
    const slides = Array.from(container.querySelectorAll<HTMLElement>("[data-reel-index]"));

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.getAttribute("data-reel-index") || 0);
            setActiveIdx((prev) => {
              if (prev !== idx) setHasSwiped(true);
              return idx;
            });
            setPausedId(null);
          }
        }
      },
      { root: container, threshold: 0.6 }
    );

    slides.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [isOpen, reels.length]);

  // Prewarm next 1-2 upcoming reels so vertical swiping starts on frame 0 with zero stall
  useEffect(() => {
    if (!isOpen) return;
    const next1 = reels[activeIdx + 1];
    const next2 = reels[activeIdx + 2];
    if (next1?.video_url) void prewarmVideo(next1.video_url, { includeFirstChunk: true });
    if (next2?.video_url) void prewarmVideo(next2.video_url, { includeFirstChunk: false });
  }, [isOpen, activeIdx, reels]);

  if (!isOpen) return null;

  const handleTogglePlay = (projId: string) => {
    const vid = videoRefs.current[projId];
    if (!vid) return;
    if (vid.paused) {
      setPausedId(null);
      vid.play().catch(() => undefined);
    } else {
      setPausedId(projId);
      vid.pause();
    }
  };

  const handleShare = async (proj: ProjectItem) => {
    const title = isEs ? proj.title_es : proj.title_en;
    const shareUrl = proj.live_url || `https://johelostudio.com/#trabajos`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${title} · Johelo Studio`, url: shareUrl });
        return;
      }
    } catch {
      // user cancelled or unavailable
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(proj.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEs ? "Visor de Reels Johelo Studio" : "Johelo Studio Reels Viewer"}
      className="fixed inset-0 z-[95] h-[100dvh] w-full bg-black text-johelo-paper"
    >
      {/* Top Floating Bar: Close + Counter */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-4"
        style={{ paddingTop: "max(14px, env(safe-area-inset-top))" }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={isEs ? "Cerrar visor de reels" : "Close reels viewer"}
          className="pointer-events-auto inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md active:bg-johelo-orange active:text-johelo-ink"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-johelo-orange" />
          <span className="font-mono-tech text-[11px] font-bold text-white">
            Reels · {String(activeIdx + 1).padStart(2, "0")}/{String(reels.length).padStart(2, "0")}
          </span>
        </div>
      </div>

      {/* Vertical Scroll-Snap Container */}
      <div
        ref={scrollerRef}
        className="no-scrollbar h-[100dvh] w-full snap-y snap-mandatory overflow-y-auto"
      >
        {reels.map((proj, idx) => {
          const title = isEs ? proj.title_es : proj.title_en;
          const result = isEs ? proj.result_es : proj.result_en;
          const catLabel = CATEGORY_LABELS[lang][proj.category];
          const parsed = parseVideoUrl(proj.video_url);
          const isCurrent = idx === activeIdx;
          const isPaused = pausedId === proj.id;

          return (
            <div
              key={proj.id}
              data-reel-index={idx}
              className="relative flex h-[100dvh] w-full snap-start snap-always items-center justify-center overflow-hidden bg-black"
            >
              {/* Fullscreen Media Stage */}
              {parsed?.kind === "direct" ? (
                <InstantVideo
                  ref={(el) => {
                    videoRefs.current[proj.id] = el;
                  }}
                  src={parsed.src}
                  hlsSrc={parsed.hlsSrc}
                  fastSrc={parsed.fastSrc}
                  poster={proj.cover_image}
                  active={isCurrent && !isPaused}
                  shouldLoad={Math.abs(idx - activeIdx) <= 1}
                  autoPlay
                  playsInline
                  loop
                  muted={muted}
                  onMutedAutoFallback={() => setMuted(true)}
                  onClick={() => handleTogglePlay(proj.id)}
                  className="h-full w-full cursor-pointer object-cover"
                  posterClassName="object-cover"
                />
              ) : parsed ? (
                isCurrent ? (
                  <iframe
                    src={parsed.embedUrl}
                    title={title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <img
                    src={proj.cover_image}
                    alt={title}
                    className="h-full w-full object-cover"
                  />
                )
              ) : (
                <img
                  src={proj.cover_image}
                  alt={title}
                  className="h-full w-full object-cover"
                />
              )}

              {/* Subtle Top & Bottom Protective Scrims */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/75 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/92 via-black/55 to-transparent"
              />

              {/* Transient Paused Indicator */}
              {isPaused && parsed?.kind === "direct" && (
                <button
                  type="button"
                  onClick={() => handleTogglePlay(proj.id)}
                  aria-label={isEs ? "Reanudar video" : "Resume video"}
                  className="absolute inset-0 z-10 flex cursor-pointer items-center justify-center border-0 bg-black/20"
                >
                  <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-johelo-orange/95 text-johelo-ink shadow-2xl">
                    <Play className="ml-0.5 h-7 w-7 fill-current" />
                  </span>
                </button>
              )}

              {/* Right-Side Vertical Action Rail (Instagram Reels Ergonomics) */}
              <div className="absolute right-3 bottom-28 z-20 flex flex-col items-center gap-3">
                {parsed?.kind === "direct" && (
                  <button
                    type="button"
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? (isEs ? "Activar sonido" : "Unmute") : isEs ? "Silenciar" : "Mute"}
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md active:bg-johelo-orange active:text-johelo-ink"
                  >
                    {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                  </button>
                )}

                {parsed?.kind === "direct" && (
                  <button
                    type="button"
                    onClick={() => handleTogglePlay(proj.id)}
                    aria-label={isPaused ? (isEs ? "Reproducir" : "Play") : isEs ? "Pausar" : "Pause"}
                    className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md"
                  >
                    {isPaused ? <Play className="ml-0.5 h-4 w-4 fill-current" /> : <Pause className="h-4 w-4" />}
                  </button>
                )}

                {proj.live_url && (
                  <a
                    href={proj.live_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={getPublishedLinkLabel(proj.live_url, proj.category, lang)}
                    title={getPublishedLinkLabel(proj.live_url, proj.category, lang)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white no-underline backdrop-blur-md active:bg-johelo-orange active:text-johelo-ink"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => void handleShare(proj)}
                  aria-label={isEs ? "Compartir reel" : "Share reel"}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md"
                >
                  {copiedId === proj.id ? (
                    <Check className="h-4 w-4 text-johelo-green" />
                  ) : (
                    <Share2 className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onInspectDetails(proj);
                  }}
                  aria-label={isEs ? "Ver ficha completa" : "View full case"}
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/60 text-white backdrop-blur-md"
                >
                  <Info className="h-4 w-4" />
                </button>
              </div>

              {/* Bottom Metadata + High-Conversion CTA */}
              <div
                className="absolute inset-x-0 bottom-0 z-20 px-4 pr-16"
                style={{ paddingBottom: "max(18px, env(safe-area-inset-bottom))" }}
              >
                {!hasSwiped && reels.length > 1 && isCurrent && (
                  <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 px-3 py-1 text-[11px] font-semibold text-white/85 backdrop-blur-md">
                    <ChevronsUpDown className="h-3.5 w-3.5 text-johelo-orange" aria-hidden="true" />
                    <span>{isEs ? "Desliza arriba/abajo para más Reels" : "Swipe up/down for more Reels"}</span>
                  </div>
                )}

                <p className="font-mono-tech m-0 text-[11px] font-bold text-johelo-orange">
                  {proj.client_name} · {proj.year}
                </p>
                <h2 className="font-display m-0 mt-0.5 text-[18px] leading-tight font-black tracking-[-0.02em] text-white uppercase">
                  {title}
                </h2>
                {result && (
                  <p className="m-0 mt-1 line-clamp-2 text-[12.5px] leading-snug text-white/78">
                    {result}
                  </p>
                )}

                <div className="mt-3.5 flex items-center gap-2">
                  <a
                    href={`/agendar?service=${encodeURIComponent(catLabel)}&plan=${encodeURIComponent(title)}`}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-johelo-orange px-5 text-[13.5px] font-bold whitespace-nowrap text-johelo-ink no-underline shadow-xl active:opacity-90"
                  >
                    <span>{isEs ? "Quiero un video así" : "I want a video like this"}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default MobileSocialGallery;
