"use client";

import { useState } from "react";
import { ArrowUpRight, ExternalLink, Maximize2, Play, X } from "lucide-react";
import { ChapterTicker, TransformBox, TriadMarks } from "@/components/ui/brutalist-motifs";
import { InstantVideo } from "@/components/ui/instant-video";
import { CATEGORY_LABELS, getPublishedLinkLabel, parseVideoUrl } from "@/lib/i18n";
import { prewarmVideo } from "@/lib/video-prewarm";
import type { Lang, ProjectCategory, ProjectItem } from "@/lib/types";

interface DisciplineChaptersProps {
  projects: ProjectItem[];
  lang: Lang;
  onInspectProject: (project: ProjectItem) => void;
}

/**
 * Inline playable artwork card (Zero-friction 1-tap playback right inside the chapter showcase!):
 * - For Vertical 9:16 Reels: renders tall real phone-ratio stage where 1 tap plays YouTube Short / Cloudinary / Vimeo inline.
 * - For Horizontal 16:9 Videos & Web showcases: renders huge widescreen board with 1-tap inline playback.
 * - For Static Design / Identity / Packaging boards: full-bleed Behance-scale board with 1-tap case inspection.
 */
function ShowcaseBoard({
  project,
  lang,
  variant,
  surface = "dark",
  onInspect,
}: {
  project: ProjectItem;
  lang: Lang;
  variant: "reel-9-16" | "wide-hero" | "editorial-board";
  surface?: "dark" | "light";
  onInspect: (p: ProjectItem) => void;
}) {
  const [playingInline, setPlayingInline] = useState(false);
  const isEs = lang === "es";
  const title = isEs ? project.title_es : project.title_en;
  const result = isEs ? project.result_es : project.result_en;
  const parsed = parseVideoUrl(project.video_url);
  const isLight = surface === "light";

  const frameClass =
    variant === "reel-9-16"
      ? "aspect-[9/16]"
      : variant === "wide-hero"
      ? "aspect-[16/9]"
      : "aspect-[16/10]";

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-[20px] border transition-colors ${
        isLight
          ? "border-johelo-ink/15 bg-johelo-paper text-johelo-ink hover:border-johelo-orange"
          : "border-johelo-paper/12 bg-johelo-ink-soft text-johelo-paper hover:border-johelo-orange/70"
      }`}
    >
      {/* Pure Full-Scale Media Stage */}
      <div className={`relative w-full overflow-hidden bg-johelo-ink ${frameClass}`}>
        {playingInline && parsed ? (
          <>
            {parsed.kind === "direct" ? (
              <InstantVideo
                src={parsed.src}
                hlsSrc={parsed.hlsSrc}
                fastSrc={parsed.fastSrc}
                poster={project.cover_image}
                controls
                active
                autoPlay
                playsInline
                className="h-full w-full bg-johelo-ink object-contain"
                posterClassName="object-contain"
              />
            ) : (
              <iframe
                src={parsed.embedUrl}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
                className="h-full w-full border-0"
              />
            )}
            <button
              type="button"
              onClick={() => setPlayingInline(false)}
              aria-label={isEs ? "Detener video" : "Stop video"}
              className="absolute top-3 right-3 z-20 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-johelo-paper/20 bg-johelo-ink/85 text-johelo-paper backdrop-blur-sm transition-colors hover:bg-johelo-orange hover:text-johelo-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onMouseEnter={() => {
              if (parsed) void prewarmVideo(project.video_url);
            }}
            onPointerDown={() => {
              if (parsed) void prewarmVideo(project.video_url);
            }}
            onClick={() => (parsed ? setPlayingInline(true) : onInspect(project))}
            aria-label={
              parsed
                ? isEs
                  ? `Reproducir ${title}`
                  : `Play ${title}`
                : isEs
                ? `Ver detalle de ${title}`
                : `Inspect ${title}`
            }
            className="relative block h-full w-full cursor-pointer border-0 bg-transparent p-0 text-left"
          >
            <img
              src={project.cover_image}
              srcSet={`${project.cover_image_sm} 540w, ${project.cover_image} 1200w`}
              sizes={
                variant === "wide-hero"
                  ? "(max-width: 768px) 96vw, 1340px"
                  : variant === "reel-9-16"
                  ? "(max-width: 640px) 84vw, 420px"
                  : "(max-width: 768px) 96vw, 660px"
              }
              alt={title}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const el = e.currentTarget;
                if (!el.dataset.fb) {
                  el.dataset.fb = "1";
                  el.srcset = "";
                  el.src = "/media/projects/ciclico-video.webp";
                }
              }}
              className="h-full w-full object-cover"
            />

            {/* Subtle top technical format label */}
            <span className="font-mono-tech pointer-events-none absolute top-3 left-3 rounded bg-johelo-ink/80 px-2.5 py-1 text-[11px] font-medium text-johelo-paper backdrop-blur-sm">
              {parsed
                ? project.video_aspect === "9:16"
                  ? "Reel 9:16"
                  : "Video 16:9"
                : project.year}
            </span>

            {/* Center 1-Click Play Action for Video Projects */}
            {parsed ? (
              <span className="absolute inset-0 flex items-center justify-center bg-johelo-ink/25 transition-colors group-hover:bg-johelo-ink/40">
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-johelo-orange text-johelo-ink shadow-2xl transition-transform duration-200 group-hover:scale-105">
                  <Play className="ml-0.5 h-6 w-6 fill-current" aria-hidden="true" />
                </span>
              </span>
            ) : (
              <span className="pointer-events-none absolute right-3 bottom-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-johelo-paper/20 bg-johelo-ink/80 text-johelo-paper opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
          </button>
        )}
      </div>

      {/* Sharp Editorial Footer Metadata Bar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3.5 sm:px-5 ${
          isLight ? "border-johelo-ink/12" : "border-johelo-paper/10"
        }`}
      >
        <div className="min-w-0 flex-1">
          <h3 className="m-0 truncate text-[16px] font-bold tracking-[-0.02em] sm:text-[18px]">
            {title}
          </h3>
          <p
            className={`font-mono-tech m-0 mt-0.5 text-[12px] font-medium ${
              isLight ? "text-johelo-orange-deep" : "text-johelo-orange"
            }`}
          >
            {project.client_name} · {project.year}
          </p>
          {result && (
            <p
              className={`m-0 mt-1 line-clamp-2 text-[12.5px] leading-snug ${
                isLight ? "text-johelo-ink/68" : "text-johelo-paper/62"
              }`}
            >
              {result}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {project.live_url && (
            <a
              href={project.live_url}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 text-xs font-semibold whitespace-nowrap no-underline transition-colors ${
                isLight
                  ? "border-johelo-ink/20 text-johelo-ink hover:bg-johelo-ink hover:text-johelo-paper"
                  : "border-johelo-paper/18 text-johelo-paper hover:bg-johelo-paper hover:text-johelo-ink"
              }`}
            >
              <span>{getPublishedLinkLabel(project.live_url, project.category, lang)}</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={() => onInspect(project)}
            className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              isLight
                ? "bg-johelo-ink text-johelo-paper hover:bg-johelo-orange hover:text-johelo-ink"
                : "bg-johelo-paper/10 text-johelo-paper hover:bg-johelo-orange hover:text-johelo-ink"
            }`}
          >
            <span>{isEs ? "Ver caso" : "Details"}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * Full-Scale Discipline Showcase Chapters (Behance-inspired brutalist cadence):
 * Gives Joel's real Videos/Reels, Websites, Identity, and Packaging massive breathing room.
 */
export function DisciplineChapters({
  projects,
  lang,
  onInspectProject,
}: DisciplineChaptersProps) {
  const isEs = lang === "es";

  const visiblePortfolio = projects.filter((p) => p.show_in_carousel !== 0);
  const pool = visiblePortfolio.length ? visiblePortfolio : projects;

  const byCat: Record<ProjectCategory, ProjectItem[]> = {
    video: pool.filter((p) => p.category === "video"),
    web: pool.filter((p) => p.category === "web"),
    identity: pool.filter((p) => p.category === "identity"),
    packaging: pool.filter((p) => p.category === "packaging"),
  };

  const chapterMeta: {
    id: ProjectCategory;
    num: string;
    anchor: string;
    titleTop: string;
    titleBox: string;
    desc: string;
    ticker: string[];
    surface: "dark" | "light";
  }[] = [
    {
      id: "video",
      num: "01",
      anchor: "cap-video",
      titleTop: isEs ? "VIDEO &" : "VIDEO &",
      titleBox: isEs ? "REELS" : "REELS",
      desc: isEs
        ? "Edición comercial en DaVinci Resolve: ritmo de retención, diseño sonoro multicapa y colorimetría lista para pauta."
        : "Commercial editing in DaVinci Resolve: scroll-stopping pacing, layered SFX, and ad-ready color grading.",
      ticker: isEs
        ? ["VIDEO & REELS", "DAVINCI RESOLVE", "PAUTA & ORGÁNICO", "RITMO REAL"]
        : ["VIDEO & REELS", "DAVINCI RESOLVE", "PAID & ORGANIC", "SHARP PACING"],
      surface: "dark",
    },
    {
      id: "web",
      num: "02",
      anchor: "cap-web",
      titleTop: isEs ? "PÁGINAS" : "HIGH-SPEED",
      titleBox: isEs ? "WEB" : "WEBSITES",
      desc: isEs
        ? "Sitios ultrarrápidos diseñados para recibir tráfico de anuncios, verse brutales en celular y convertir visitas en clientes."
        : "Ultra-fast websites built for paid traffic, surgical mobile craft, and real client conversion.",
      ticker: isEs
        ? ["PÁGINAS WEB", "CARGA INSTANTÁNEA", "CONVERSIÓN", "MÓVIL PRIMERO"]
        : ["WEBSITES", "INSTANT LOAD", "CONVERSION", "MOBILE FIRST"],
      surface: "dark",
    },
    {
      id: "identity",
      num: "03",
      anchor: "cap-identidad",
      titleTop: isEs ? "IDENTIDAD &" : "BRAND &",
      titleBox: isEs ? "LOGOS" : "LOGOS",
      desc: isEs
        ? "Construcción vectorial 100% talento humano. Marcas con carácter que funcionan igual en bordado, pantalla y calle."
        : "100% human-crafted vector marks built to command attention across screens, packaging, and print.",
      ticker: isEs
        ? ["IDENTIDAD CORPORATIVA", "LOGOTIPOS 100% HUMANOS", "SISTEMAS VISUALES", "VECTORES"]
        : ["BRAND IDENTITY", "100% HUMAN LOGOS", "VISUAL SYSTEMS", "VECTORS"],
      surface: "light",
    },
    {
      id: "packaging",
      num: "04",
      anchor: "cap-empaques",
      titleTop: isEs ? "EMPAQUES &" : "PACKAGING &",
      titleBox: isEs ? "IMPRESIÓN" : "PRINT",
      desc: isEs
        ? "Cajas, sobres, etiquetas, sellos y gran formato con criterio real de troqueles, sangrados y color CMYK de imprenta."
        : "Boxes, sleeves, labels, stamps, and large format built with real dieline and CMYK prepress mastery.",
      ticker: isEs
        ? ["EMPAQUES & CAJAS", "PREPRENSA CMYK", "GRAN FORMATO", "TROQUELES"]
        : ["PACKAGING & BOXES", "CMYK PREPRESS", "LARGE FORMAT", "DIELINES"],
      surface: "dark",
    },
  ];

  const activeChapters = chapterMeta.filter((c) => byCat[c.id].length > 0);

  return (
    <div id="trabajos" className="w-full">
      {/* TACTILE PAPER-GRID EDITORIAL MANIFESTO & CHAPTER INDEX CUT */}
      <section className="bg-paper-grid border-y border-johelo-ink/15 py-14 text-johelo-ink sm:py-20">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 md:px-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-3xl">
              <div className="mb-3 flex items-center gap-3 text-johelo-orange-deep">
                <TriadMarks className="h-4 w-4" />
                <span className="font-mono-tech text-[12px] font-semibold">
                  {isEs ? "Archivo de trabajo real · 2026" : "Real work archive · 2026"}
                </span>
              </div>
              <h2
                className="font-display m-0 text-[clamp(1.85rem,4.8vw,3.8rem)] leading-[1.02] font-black tracking-[-0.03em] text-johelo-ink uppercase"
                style={{ overflowWrap: "break-word" }}
              >
                {isEs ? "ACÁ SACAS TU PROYECTO EN SERIO." : "THIS IS WHERE YOUR BRAND LAUNCHES."}
              </h2>
            </div>

            <p className="m-0 max-w-[38ch] text-[15px] leading-relaxed font-medium text-johelo-ink/76">
              {isEs
                ? "Sin maquetas genéricas ni rellenos. Explora cada capítulo en grande y reproduce los Reels directo aquí."
                : "No generic mockups or filler. Explore every discipline full-scale and play Reels right inline."}
            </p>
          </div>

          {/* 4 Bold Brutalist Chapter Jump Cards */}
          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
            {activeChapters.map((ch) => (
              <a
                key={ch.id}
                href={`#${ch.anchor}`}
                className="group flex flex-col justify-between rounded-2xl border-2 border-johelo-ink/14 bg-johelo-paper/90 p-4 text-johelo-ink no-underline transition-colors hover:border-johelo-orange hover:bg-johelo-ink hover:text-johelo-paper"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech text-xs font-bold text-johelo-orange-deep transition-colors group-hover:text-johelo-orange">
                    {ch.num}
                  </span>
                  <span className="font-mono-tech rounded-full border border-current/20 px-2 py-0.5 text-[10.5px] font-semibold">
                    {byCat[ch.id].length} {byCat[ch.id].length === 1 ? (isEs ? "pieza" : "item") : (isEs ? "piezas" : "items")}
                  </span>
                </div>
                <div className="mt-4 flex items-end justify-between gap-2">
                  <span className="font-display text-[14px] leading-tight font-extrabold sm:text-[15px]">
                    {ch.titleTop} {ch.titleBox}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-johelo-orange-deep transition-colors group-hover:text-johelo-orange" aria-hidden="true" />
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* FULL-SCALE CHAPTERS BY DISCIPLINE */}
      {activeChapters.map((ch, chapterIdx) => {
        const items = byCat[ch.id];
        const isLight = ch.surface === "light";
        const reels = ch.id === "video" ? items.filter((p) => p.video_aspect === "9:16") : [];
        const wides = ch.id === "video" ? items.filter((p) => p.video_aspect !== "9:16") : items;

        return (
          <section
            key={ch.id}
            id={ch.anchor}
            className={
              isLight
                ? "bg-paper-grid w-full text-johelo-ink"
                : "bg-workbench-dark w-full text-johelo-paper"
            }
          >
            <ChapterTicker
              items={ch.ticker}
              tone={chapterIdx === 0 ? "orange" : isLight ? "dark" : "dark"}
            />

            <div className="mx-auto max-w-[1400px] px-4 py-14 sm:px-6 sm:py-20 md:px-10">
              {/* Giant Behance-Style Chapter Masthead */}
              <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
                <div className="min-w-0">
                  <h2
                    className="font-display m-0 flex flex-wrap items-center gap-x-3 gap-y-2 text-[clamp(2rem,5.4vw,4.35rem)] leading-[1.02] font-black tracking-[-0.03em] uppercase"
                    style={{ overflowWrap: "break-word" }}
                  >
                    <span
                      className={`font-mono-tech text-[0.42em] font-bold ${
                        isLight ? "text-johelo-orange-deep" : "text-johelo-orange"
                      }`}
                    >
                      {ch.num}
                    </span>
                    <span>{ch.titleTop}</span>
                    <TransformBox
                      className={isLight ? "text-johelo-orange-deep" : "text-johelo-orange"}
                    >
                      {ch.titleBox}
                    </TransformBox>
                  </h2>
                </div>

                <div className="flex max-w-md flex-col items-start gap-3 sm:items-end sm:text-right">
                  <p
                    className={`m-0 text-[14.5px] leading-relaxed ${
                      isLight ? "text-johelo-ink/75" : "text-johelo-paper/68"
                    }`}
                  >
                    {ch.desc}
                  </p>
                  <a
                    href={`/agendar?service=${encodeURIComponent(CATEGORY_LABELS[lang][ch.id])}`}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-4 text-xs font-bold whitespace-nowrap no-underline transition-colors ${
                      isLight
                        ? "border-johelo-ink/25 text-johelo-ink hover:bg-johelo-ink hover:text-johelo-paper"
                        : "border-johelo-paper/22 text-johelo-paper hover:border-johelo-orange hover:bg-johelo-orange hover:text-johelo-ink"
                    }`}
                  >
                    <span>{isEs ? "Cotizar esta área" : "Quote this discipline"}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* VIDEO CHAPTER: Vertical 9:16 Reels Showcase Wall */}
              {reels.length > 0 && (
                <div className="mb-8">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="font-mono-tech text-[12px] font-medium text-johelo-paper/60">
                      {isEs ? "Reels verticales 9:16 · Toca para reproducir directo" : "Vertical 9:16 Reels · Tap to play inline"}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {reels.map((item) => (
                      <ShowcaseBoard
                        key={item.id}
                        project={item}
                        lang={lang}
                        variant="reel-9-16"
                        surface={ch.surface}
                        onInspect={onInspectProject}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* WIDESCREEN / EDITORIAL BOARDS (Full-width lead board + crisp 2-col Behance pairs) */}
              {wides.length > 0 && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {wides.map((item, idx) => {
                    // When there is an odd count, give the #1 lead piece massive full-width cinema prominence!
                    const isLeadFullWidth = wides.length % 2 === 1 && idx === 0;
                    return (
                      <div key={item.id} className={isLeadFullWidth ? "lg:col-span-2" : ""}>
                        <ShowcaseBoard
                          project={item}
                          lang={lang}
                          variant={isLeadFullWidth ? "wide-hero" : "editorial-board"}
                          surface={ch.surface}
                          onInspect={onInspectProject}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export default DisciplineChapters;
