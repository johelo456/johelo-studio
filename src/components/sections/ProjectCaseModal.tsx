"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, ExternalLink, Play, X } from "lucide-react";
import { CATEGORY_LABELS, UI_COPY, getPublishedLinkLabel, parseVideoUrl } from "@/lib/i18n";
import type { Lang, ProjectItem } from "@/lib/types";

interface ProjectCaseModalProps {
  project: ProjectItem | null;
  lang: Lang;
  onClose: () => void;
  onRequestSimilar: (serviceLabel: string) => void;
}

/**
 * Click-to-Play Case Study Modal:
 * - Zero video bytes downloaded until the user explicitly presses Play.
 * - Supports YouTube (watch/shorts/youtu.be), Vimeo, and Cloudflare R2 MP4 streams.
 */
export function ProjectCaseModal({
  project,
  lang,
  onClose,
  onRequestSimilar,
}: ProjectCaseModalProps) {
  const [playingVideo, setPlayingVideo] = useState(false);

  useEffect(() => {
    setPlayingVideo(Boolean(parseVideoUrl(project?.video_url)));
  }, [project?.id, project?.video_url]);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [project, onClose]);

  if (!project) return null;

  const t = UI_COPY[lang].modal;
  const title = lang === "es" ? project.title_es : project.title_en;
  const cat = CATEGORY_LABELS[lang][project.category];
  const problem = lang === "es" ? project.problem_es : project.problem_en;
  const solution = lang === "es" ? project.solution_es : project.solution_en;
  const result = lang === "es" ? project.result_es : project.result_en;
  const parsedVideo = parseVideoUrl(project.video_url);

  return (
    <div
      className="fixed inset-0 z-80 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[28px] border-t border-johelo-paper/16 bg-johelo-ink-soft text-johelo-paper shadow-2xl sm:max-h-[92svh] sm:rounded-3xl sm:border"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile tactile bottom-sheet grabber pill */}
        <div className="flex justify-center pt-2.5 pb-1 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-johelo-paper/28" />
        </div>

        {/* Top bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-johelo-paper/10 bg-johelo-ink-soft/95 px-4 py-3 backdrop-blur sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <p className="m-0 text-xs font-semibold text-johelo-orange">
              {cat} · {project.client_name} · {project.year}
            </p>
            <h3 className="m-0 truncate text-base font-bold tracking-[-0.02em] text-johelo-paper sm:text-xl">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-johelo-paper/10 text-johelo-paper transition-colors hover:bg-johelo-paper/18"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Sheet Body */}
        <div className="min-h-0 flex-1 overflow-y-auto">

        {/* Media / Click-to-Play Video Facade (adapts automatically to 9:16 Vertical Reels vs 16:9) */}
        <div
          className={
            playingVideo && project.video_aspect === "9:16"
              ? "relative mx-auto my-3 aspect-[9/16] max-h-[65svh] w-auto overflow-hidden rounded-2xl bg-black"
              : playingVideo
              ? "relative aspect-video w-full overflow-hidden bg-black"
              : "relative aspect-[16/10] w-full overflow-hidden bg-johelo-ink"
          }
        >
          {playingVideo && parsedVideo ? (
            parsedVideo.kind === "direct" ? (
              <video
                src={parsedVideo.src}
                poster={project.cover_image}
                controls
                autoPlay
                playsInline
                preload="metadata"
                className="h-full w-full object-contain bg-black"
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
            )
          ) : (
            <>
              <img
                src={project.cover_image}
                alt={title}
                width={1200}
                height={800}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const el = e.currentTarget;
                  if (!el.dataset.fb) {
                    el.dataset.fb = "1";
                    el.src = "/media/projects/ciclico-video.webp";
                  }
                }}
                className="h-full w-full object-cover"
              />
              {parsedVideo && (
                <button
                  type="button"
                  onClick={() => setPlayingVideo(true)}
                  className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/35 transition-colors hover:bg-black/45"
                >
                  <span className="inline-flex items-center gap-2.5 rounded-full bg-johelo-orange px-6 py-3.5 text-sm font-bold text-johelo-ink shadow-xl">
                    <Play className="h-4 w-4 fill-current" />
                    {t.watchVideo}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
        {playingVideo && parsedVideo && parsedVideo.kind !== "direct" && (
          <div className="flex justify-end px-5 pt-2">
            <a
              href={parsedVideo.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-johelo-paper/55 no-underline hover:text-johelo-orange"
            >
              <span>{lang === "es" ? "¿No carga? Abrir video externo" : "Open external video"}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        {/* Business story: Problem -> Solution -> Result */}
        <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3 sm:gap-4 sm:p-6">
          <div className="rounded-2xl border border-johelo-paper/10 bg-johelo-paper/[0.03] p-4">
            <h4 className="m-0 text-xs font-bold tracking-wide text-johelo-paper/55 uppercase">
              {t.problem}
            </h4>
            <p className="mt-2 mb-0 text-[13.5px] leading-relaxed text-johelo-paper/85">{problem}</p>
          </div>

          <div className="rounded-2xl border border-johelo-paper/10 bg-johelo-paper/[0.03] p-4">
            <h4 className="m-0 text-xs font-bold tracking-wide text-johelo-orange uppercase">
              {t.solution}
            </h4>
            <p className="mt-2 mb-0 text-[13.5px] leading-relaxed text-johelo-paper/85">{solution}</p>
          </div>

          <div className="rounded-2xl border border-johelo-green/25 bg-johelo-green/[0.07] p-4">
            <h4 className="m-0 text-xs font-bold tracking-wide text-johelo-green uppercase">
              {t.result}
            </h4>
            <p className="mt-2 mb-0 text-[13.5px] leading-relaxed text-johelo-paper/90">{result}</p>
          </div>
        </div>
        </div>

        {/* Sticky Bottom Actions (thumb-reachable on mobile) */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-t border-johelo-paper/12 bg-johelo-ink-soft/98 px-4 pt-3.5 sm:px-6 sm:py-4"
          style={{ paddingBottom: "max(14px, env(safe-area-inset-bottom))" }}
        >
          {project.live_url ? (
            <a
              href={project.live_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-johelo-paper/18 px-4 py-2 text-xs font-semibold text-johelo-paper no-underline hover:bg-johelo-paper/8"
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
            className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-johelo-orange px-5 py-2.5 text-sm font-bold text-johelo-ink transition-opacity hover:opacity-95 sm:flex-initial"
          >
            {t.wantSimilar}
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
