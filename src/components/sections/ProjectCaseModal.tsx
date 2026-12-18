"use client";

import * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Images,
  Maximize2,
  Play,
  X,
} from "lucide-react";
import { GradualBlur } from "@/components/ui/gradual-blur";
import { InstantVideo } from "@/components/ui/instant-video";
import { CATEGORY_LABELS, UI_COPY, getPublishedLinkLabel, parseVideoUrl } from "@/lib/i18n";
import type { Lang, ProjectItem } from "@/lib/types";

interface ProjectCaseModalProps {
  project: ProjectItem | null;
  lang: Lang;
  onClose: () => void;
  onRequestSimilar: (serviceLabel: string) => void;
}

/**
 * Uncropped Multi-Image Behance/iOS Sheet + Click-to-Play Video + Fullscreen Zoom Lightbox:
 * - ZERO cropping (`object-contain` on matte obsidian canvas) so posters, shirts, logos & UIs show 100% intact.
 * - Supports full multi-image galleries (`project.gallery_images`) with swipe, arrows, thumbnails, and 1-tap fullscreen zoom.
 * - Features iOS 16 frosted-glass segmented switch (`Video` | `Galería`) when a project has both (e.g. SuperCool B2B).
 * - Progressive <GradualBlur /> feathers scrollable details softly into the sticky bottom CTA bar.
 */
export function ProjectCaseModal({
  project,
  lang,
  onClose,
  onRequestSimilar,
}: ProjectCaseModalProps) {
  const isEs = lang === "es";
  const parsedVideo = parseVideoUrl(project?.video_url);

  // Build deduplicated full-resolution image slides (gallery_images prioritized, cover_image included if unique)
  const slides = useMemo(() => {
    if (!project) return [];
    const list: string[] = [];
    const pushUnique = (u?: string) => {
      const clean = (u || "").trim();
      if (clean && !list.includes(clean)) list.push(clean);
    };
    if (Array.isArray(project.gallery_images) && project.gallery_images.length > 0) {
      for (const u of project.gallery_images) pushUnique(u);
      // Include composed cover at the end if distinct (e.g. RNV2 Espalda + Frente first, Diptych 3rd!)
      pushUnique(project.cover_image);
    } else {
      pushUnique(project.cover_image);
    }
    return list;
  }, [project]);

  const [mediaMode, setMediaMode] = useState<"video" | "gallery">("gallery");
  const [slideIdx, setSlideIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSlideIdx(0);
    setLightboxOpen(false);
    setMediaMode(parsedVideo ? "video" : "gallery");
  }, [project?.id, Boolean(parsedVideo)]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxOpen) setLightboxOpen(false);
        else onClose();
      } else if (e.key === "ArrowRight" && slides.length > 1) {
        setSlideIdx((i) => (i + 1) % slides.length);
      } else if (e.key === "ArrowLeft" && slides.length > 1) {
        setSlideIdx((i) => (i - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [project, lightboxOpen, slides.length, onClose]);

  if (!project) return null;

  const t = UI_COPY[lang].modal;
  const title = isEs ? project.title_es : project.title_en;
  const cat = CATEGORY_LABELS[lang][project.category];
  const problem = isEs ? project.problem_es : project.problem_en;
  const solution = isEs ? project.solution_es : project.solution_en;
  const result = isEs ? project.result_es : project.result_en;

  const currentSlide = slides[slideIdx] || project.cover_image;
  const hasMultipleSlides = slides.length > 1;
  const hasBothVideoAndGallery = Boolean(parsedVideo) && slides.length > 1;

  const stepSlide = (delta: number) => {
    if (slides.length < 2) return;
    setSlideIdx((i) => (i + delta + slides.length) % slides.length);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    const pt = e.touches[0];
    if (pt) touchStartRef.current = { x: pt.clientX, y: pt.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || slides.length < 2) return;
    const pt = e.changedTouches[0];
    if (!pt) return;
    const dx = pt.clientX - start.x;
    const dy = pt.clientY - start.y;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stepSlide(dx < 0 ? 1 : -1);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-80 flex items-end justify-center bg-black/78 p-0 backdrop-blur-md sm:items-center sm:p-6"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={onClose}
      >
        <div
          className="relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[28px] border-t border-white/16 bg-johelo-ink-soft/96 text-johelo-paper shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_28px_80px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:max-h-[92svh] sm:rounded-3xl sm:border"
          onClick={(e) => e.stopPropagation()}
        >
          {/* iOS tactile bottom-sheet grabber pill */}
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-white/30" />
          </div>

          {/* Frosted iOS Top Bar */}
          <div className="z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-johelo-ink-soft/85 px-4 py-3 backdrop-blur-xl sm:px-5 sm:py-3.5">
            <div className="min-w-0">
              <p className="m-0 text-[11.5px] font-semibold text-johelo-orange">
                {cat} · {project.client_name} · {project.year}
              </p>
              <h3 className="m-0 truncate text-[16px] font-bold tracking-[-0.02em] text-johelo-paper sm:text-xl">
                {title}
              </h3>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {mediaMode === "gallery" && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  aria-label={isEs ? "Ver imagen a pantalla completa" : "View fullscreen"}
                  title={isEs ? "Ampliar pantalla completa" : "Fullscreen zoom"}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/14 bg-white/8 text-johelo-paper transition-colors hover:bg-white/16"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/14 bg-white/10 text-johelo-paper transition-colors hover:bg-white/18"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Body Wrapper with Progressive <GradualBlur /> Bottom Feather */}
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <div ref={bodyScrollRef} className="h-full overflow-y-auto pb-8">
              {/* iOS Segmented Switcher when project has BOTH Video Tour and High-Res Gallery */}
              {hasBothVideoAndGallery && (
                <div className="flex justify-center bg-[#090807] px-4 pt-3">
                  <div className="inline-flex items-center gap-1 rounded-full border border-white/14 bg-white/8 p-1 backdrop-blur-xl">
                    <button
                      type="button"
                      onClick={() => setMediaMode("video")}
                      className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border-0 px-3.5 text-xs font-bold transition-colors ${
                        mediaMode === "video"
                          ? "bg-johelo-orange text-johelo-ink"
                          : "bg-transparent text-johelo-paper/75"
                      }`}
                    >
                      <Film className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isEs ? "Video" : "Video"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaMode("gallery")}
                      className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border-0 px-3.5 text-xs font-bold transition-colors ${
                        mediaMode === "gallery"
                          ? "bg-johelo-orange text-johelo-ink"
                          : "bg-transparent text-johelo-paper/75"
                      }`}
                    >
                      <Images className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isEs ? `Galería (${slides.length})` : `Gallery (${slides.length})`}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* UNCROPPED FULL-FIDELITY MEDIA STAGE */}
              {mediaMode === "video" && parsedVideo ? (
                <div className="bg-black py-2">
                  <div
                    className={
                      project.video_aspect === "9:16"
                        ? "relative mx-auto aspect-[9/16] max-h-[64dvh] w-auto overflow-hidden rounded-2xl bg-black"
                        : "relative aspect-video w-full overflow-hidden bg-black"
                    }
                  >
                    {parsedVideo.kind === "direct" ? (
                      <InstantVideo
                        src={parsedVideo.src}
                        hlsSrc={parsedVideo.hlsSrc}
                        fastSrc={parsedVideo.fastSrc}
                        poster={project.cover_image}
                        controls
                        active
                        autoPlay
                        playsInline
                        className="h-full w-full bg-black object-contain"
                        posterClassName="object-contain"
                      />
                    ) : (
                      <iframe
                        src={parsedVideo.embedUrl}
                        title={title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        className="h-full w-full border-0"
                      />
                    )}
                  </div>
                  {parsedVideo.kind !== "direct" && (
                    <div className="flex justify-end px-4 pt-2">
                      <a
                        href={parsedVideo.watchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-johelo-paper/60 no-underline hover:text-johelo-orange"
                      >
                        <span>
                          {isEs ? "¿No carga? Abrir video externo" : "Open external video"}
                        </span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-[#090807]">
                  {/* Full Uncropped Artwork Viewer (Swipe + Tap to Fullscreen Zoom) */}
                  <div
                    onTouchStart={onTouchStart}
                    onTouchEnd={onTouchEnd}
                    className="relative flex min-h-[300px] w-full items-center justify-center px-2 py-3 sm:min-h-[380px] sm:px-6 sm:py-5"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      aria-label={isEs ? "Ampliar imagen" : "Zoom image"}
                      className="group relative flex max-h-[62dvh] w-full cursor-zoom-in items-center justify-center border-0 bg-transparent p-0"
                    >
                      <img
                        key={currentSlide}
                        src={currentSlide}
                        alt={`${title} (${slideIdx + 1}/${slides.length})`}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const el = e.currentTarget;
                          if (!el.dataset.fb) {
                            el.dataset.fb = "1";
                            el.src = project.cover_image;
                          }
                        }}
                        className="max-h-[60dvh] w-auto max-w-full rounded-xl object-contain shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
                      />
                    </button>

                    {/* Top-right slide counter + zoom hint */}
                    <div className="pointer-events-none absolute top-3 right-3 flex items-center gap-1.5">
                      {hasMultipleSlides && (
                        <span className="font-mono-tech rounded-full border border-white/15 bg-black/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                          {slideIdx + 1} / {slides.length}
                        </span>
                      )}
                      <span className="rounded-full border border-white/15 bg-black/70 px-2.5 py-1 text-[10.5px] font-semibold text-white/85 backdrop-blur-md">
                        {isEs ? "Toca para ampliar" : "Tap to zoom"}
                      </span>
                    </div>

                    {/* Left / Right Swipe Arrows */}
                    {hasMultipleSlides && (
                      <>
                        <button
                          type="button"
                          onClick={() => stepSlide(-1)}
                          aria-label={isEs ? "Imagen anterior" : "Previous image"}
                          className="absolute top-1/2 left-2.5 z-10 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md active:bg-johelo-orange active:text-johelo-ink sm:left-4"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => stepSlide(1)}
                          aria-label={isEs ? "Siguiente imagen" : "Next image"}
                          className="absolute top-1/2 right-2.5 z-10 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/65 text-white backdrop-blur-md active:bg-johelo-orange active:text-johelo-ink sm:right-4"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}

                    {/* Quick Watch Video button when starting on gallery */}
                    {parsedVideo && (
                      <button
                        type="button"
                        onClick={() => setMediaMode("video")}
                        className="absolute bottom-3 left-3 inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-johelo-orange px-3.5 text-xs font-bold text-johelo-ink shadow-xl"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{t.watchVideo}</span>
                      </button>
                    )}
                  </div>

                  {/* Crisp Horizontal Thumbnail Strip for Multi-Board Projects (Behance / RNV2 / SuperCool) */}
                  {hasMultipleSlides && (
                    <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-t border-white/10 bg-[#0d0b09] px-3 py-2.5 sm:justify-center sm:px-6">
                      {slides.map((imgUrl, idx) => {
                        const active = idx === slideIdx;
                        return (
                          <button
                            key={imgUrl}
                            type="button"
                            onClick={() => setSlideIdx(idx)}
                            aria-label={`${isEs ? "Ver lámina" : "View board"} ${idx + 1}`}
                            aria-pressed={active}
                            className={`relative h-14 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 bg-johelo-ink p-0 transition-transform ${
                              active
                                ? "scale-105 border-johelo-orange"
                                : "border-white/14 opacity-60 hover:opacity-95"
                            }`}
                          >
                            <img
                              src={imgUrl}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Business story: Problem -> Solution -> Result */}
              <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3 sm:gap-4 sm:p-6">
                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h4 className="m-0 text-xs font-bold tracking-wide text-johelo-paper/55 uppercase">
                    {t.problem}
                  </h4>
                  <p className="mt-2 mb-0 text-[13.5px] leading-relaxed text-johelo-paper/85">
                    {problem}
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h4 className="m-0 text-xs font-bold tracking-wide text-johelo-orange uppercase">
                    {t.solution}
                  </h4>
                  <p className="mt-2 mb-0 text-[13.5px] leading-relaxed text-johelo-paper/85">
                    {solution}
                  </p>
                </div>

                <div className="rounded-2xl border border-johelo-green/25 bg-johelo-green/[0.07] p-4">
                  <h4 className="m-0 text-xs font-bold tracking-wide text-johelo-green uppercase">
                    {t.result}
                  </h4>
                  <p className="mt-2 mb-0 text-[13.5px] leading-relaxed text-johelo-paper/90">
                    {result}
                  </p>
                </div>
              </div>
            </div>

            {/* Progressive GradualBlur at bottom of modal scroll area */}
            <GradualBlur
              position="bottom"
              target="parent"
              container={bodyScrollRef}
              height="3.5rem"
              strength={1.5}
              layers={6}
              curve="bezier"
              exponential
              tint="rgba(26, 22, 19, 0.88)"
              autoHide
              zIndex={15}
            />
          </div>

          {/* Sticky Frosted Bottom Actions (thumb-reachable on mobile) */}
          <div
            className="z-20 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/12 bg-johelo-ink-soft/92 px-4 pt-3.5 backdrop-blur-xl sm:px-6 sm:py-4"
            style={{ paddingBottom: "max(14px, env(safe-area-inset-bottom))" }}
          >
            {project.live_url ? (
              <a
                href={project.live_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-white/18 bg-white/6 px-4 py-2 text-xs font-semibold text-johelo-paper no-underline hover:bg-white/12"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {getPublishedLinkLabel(project.live_url, project.category, lang)}
              </a>
            ) : (
              <span className="hidden text-xs text-johelo-paper/50 sm:inline">
                Johelo Studio · {project.year}
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestSimilar(cat);
              }}
              className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-johelo-orange px-5 py-2.5 text-sm font-bold text-johelo-ink shadow-[0_6px_24px_rgba(255,106,0,0.35)] transition-opacity hover:opacity-95 sm:flex-initial"
            >
              {t.wantSimilar}
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* FULLSCREEN ZERO-CROP IMAGE LIGHTBOX (iOS Photos style) */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEs ? "Vista ampliada" : "Fullscreen artwork view"}
          onClick={() => setLightboxOpen(false)}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className="fixed inset-0 z-[105] flex flex-col items-center justify-center bg-black/96 p-3 backdrop-blur-xl"
        >
          <div
            className="fixed inset-x-0 top-0 z-20 flex items-center justify-between px-4"
            style={{ paddingTop: "max(14px, env(safe-area-inset-top))" }}
          >
            <span className="font-mono-tech rounded-full border border-white/15 bg-black/70 px-3 py-1.5 text-xs font-bold text-white">
              {slideIdx + 1} / {slides.length} · {project.client_name}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={isEs ? "Cerrar vista ampliada" : "Close fullscreen"}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/75 text-white active:bg-johelo-orange active:text-johelo-ink"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <img
            src={currentSlide}
            alt={title}
            onClick={(e) => e.stopPropagation()}
            referrerPolicy="no-referrer"
            className="max-h-[84dvh] max-w-full rounded-lg object-contain shadow-2xl"
          />

          {hasMultipleSlides && (
            <div
              className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-center gap-4 px-4"
              style={{ paddingBottom: "max(18px, env(safe-area-inset-bottom))" }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => stepSlide(-1)}
                aria-label={isEs ? "Anterior" : "Previous"}
                className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/12 text-white backdrop-blur-md active:bg-johelo-orange active:text-johelo-ink"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="text-xs font-semibold text-white/75">
                {isEs ? "Desliza o usa las flechas" : "Swipe or tap arrows"}
              </span>
              <button
                type="button"
                onClick={() => stepSlide(1)}
                aria-label={isEs ? "Siguiente" : "Next"}
                className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/12 text-white backdrop-blur-md active:bg-johelo-orange active:text-johelo-ink"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
