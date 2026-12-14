"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { JoheloLogo } from "./johelo-logo";
import { TransformBox, TriadMarks } from "./brutalist-motifs";
import { CATEGORY_LABELS, parseVideoUrl } from "@/lib/i18n";
import type { Lang, ProjectItem, SiteSettings } from "@/lib/types";

export interface JoheloKineticHeroProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  settings: SiteSettings;
  projects: ProjectItem[];
  onInspectProject: (project: ProjectItem) => void;
  activePath?: "/" | "/planes" | "/agendar";
  reducedMotion?: boolean;
}

/**
 * Brutalist Cinema Masthead Header:
 * Sharp studio mark left, concise uppercase nav center, ES/EN + primary Reunirnos CTA right.
 * Zero public Admin link.
 */
export function SiteHeader({
  lang,
  onToggleLang,
  brand,
  activePath = "/",
  theme = "dark",
}: {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  brand: string;
  activePath?: "/" | "/planes" | "/agendar";
  theme?: "dark" | "light";
}) {
  const isLight = theme === "light";
  const navItems = [
    { href: "/", label: lang === "es" ? "Inicio" : "Home" },
    { href: "/#trabajos", label: lang === "es" ? "Trabajos" : "Work" },
    { href: "/planes", label: lang === "es" ? "Planes" : "Pricing" },
    { href: "/agendar", label: lang === "es" ? "Reunirnos" : "Meet" },
  ];

  return (
    <header
      className={`relative z-30 w-full border-b ${
        isLight
          ? "border-johelo-ink/12 bg-johelo-paper/90 text-johelo-ink"
          : "border-johelo-paper/10 bg-johelo-ink/90 text-johelo-paper"
      } backdrop-blur-md`}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3.5 sm:px-6 md:px-10">
        <a
          href="/"
          className={`inline-flex min-h-[42px] items-center gap-2.5 no-underline transition-opacity hover:opacity-85 ${
            isLight ? "text-johelo-ink" : "text-johelo-paper"
          }`}
        >
          <JoheloLogo className="h-7 w-auto text-johelo-orange sm:h-8" />
          <span className="font-display text-[14px] font-extrabold tracking-[-0.02em]">
            {brand}
          </span>
        </a>

        <nav
          aria-label={lang === "es" ? "Navegación principal" : "Primary navigation"}
          className="hidden items-center gap-1 md:flex"
        >
          {navItems.map((item) => {
            const active =
              (item.href === "/" && activePath === "/") ||
              (item.href === "/planes" && activePath === "/planes") ||
              (item.href === "/agendar" && activePath === "/agendar");
            return (
              <a
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap no-underline transition-colors ${
                  active
                    ? isLight
                      ? "bg-johelo-ink text-johelo-paper"
                      : "bg-johelo-paper text-johelo-ink"
                    : isLight
                    ? "text-johelo-ink/72 hover:text-johelo-ink"
                    : "text-johelo-paper/72 hover:text-johelo-paper"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <div
            className={`inline-flex rounded-full border p-0.5 text-[11px] font-bold ${
              isLight
                ? "border-johelo-ink/16 bg-johelo-paper-muted text-johelo-ink"
                : "border-johelo-paper/16 bg-johelo-ink-soft text-johelo-paper"
            }`}
            role="group"
            aria-label={lang === "es" ? "Idioma" : "Language"}
          >
            <button
              type="button"
              onClick={() => onToggleLang("es")}
              aria-pressed={lang === "es"}
              className={`min-h-[32px] min-w-[32px] cursor-pointer rounded-full px-2 transition-colors ${
                lang === "es" ? "bg-johelo-orange text-johelo-ink" : "opacity-65 hover:opacity-100"
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => onToggleLang("en")}
              aria-pressed={lang === "en"}
              className={`min-h-[32px] min-w-[32px] cursor-pointer rounded-full px-2 transition-colors ${
                lang === "en" ? "bg-johelo-orange text-johelo-ink" : "opacity-65 hover:opacity-100"
              }`}
            >
              EN
            </button>
          </div>

          <a
            href="/agendar"
            className="hidden min-h-[42px] items-center gap-2 rounded-full bg-johelo-orange px-4 text-[12.5px] font-bold whitespace-nowrap text-johelo-ink no-underline transition-opacity hover:opacity-92 sm:inline-flex"
          >
            <span>{lang === "es" ? "Reunirnos" : "Let's meet"}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label={lang === "es" ? "Navegación móvil" : "Mobile navigation"}
        className={`flex items-center justify-between gap-1 border-t px-3 py-1.5 text-xs font-semibold md:hidden ${
          isLight
            ? "border-johelo-ink/10 bg-johelo-paper text-johelo-ink"
            : "border-johelo-paper/10 bg-johelo-ink text-johelo-paper/85"
        }`}
      >
        {navItems.map((item) => {
          const active =
            (item.href === "/" && activePath === "/") ||
            (item.href === "/planes" && activePath === "/planes") ||
            (item.href === "/agendar" && activePath === "/agendar");
          return (
            <a
              key={item.href}
              href={item.href}
              className={`flex-1 rounded-full py-1.5 text-center whitespace-nowrap no-underline transition-colors ${
                active ? "bg-johelo-orange font-bold text-johelo-ink" : ""
              }`}
            >
              {item.label}
            </a>
          );
        })}
      </nav>
    </header>
  );
}

/**
 * Oscuro Brutalista Cinematográfico Hero:
 * - Stark obsidian workbench grid + wide extended Unbounded display typography.
 * - Illustrator Free-Transform bounding box (8 white handles) around the punchline.
 * - Direct Calendar ("Reunirnos") primary CTA + Quick Quote / Plans secondary CTA.
 * - Massive widescreen Cinema Showreel frame below (supports MP4/Cloudinary/YouTube Unlisted OR slides).
 */
export function JoheloKineticHero({
  lang,
  onToggleLang,
  settings,
  projects,
  onInspectProject,
  reducedMotion = false,
}: JoheloKineticHeroProps) {
  const slides = projects.slice(0, 8);
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  const parsedHeroVideo = parseVideoUrl(settings.hero_video_url);
  const hasHeroVideo = Boolean(parsedHeroVideo) && !videoFailed && !reducedMotion;

  useEffect(() => {
    setVideoFailed(false);
  }, [settings.hero_video_url]);

  useEffect(() => {
    if (hasHeroVideo || paused || reducedMotion || slides.length < 2) return;
    const id = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % slides.length);
    }, 1700);
    return () => window.clearInterval(id);
  }, [hasHeroVideo, paused, reducedMotion, slides.length]);

  const toggleShowreelPlayback = () => {
    if (hasHeroVideo && parsedHeroVideo?.kind === "direct" && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => undefined);
        setPaused(false);
      } else {
        videoRef.current.pause();
        setPaused(true);
      }
      return;
    }
    setPaused((p) => !p);
  };

  const current = slides[activeIdx] ?? slides[0];
  const headlineTop = lang === "es" ? settings.hero_greeting_es : settings.hero_greeting_en;
  const headlineAccent = lang === "es" ? settings.hero_name : "Know how to invest.";
  const subline = lang === "es" ? settings.hero_bio_es : settings.hero_bio_en;

  return (
    <section className="bg-workbench-dark relative overflow-hidden text-johelo-paper">
      <div aria-hidden="true" className="hero-atmosphere pointer-events-none absolute inset-0" />

      <SiteHeader
        lang={lang}
        onToggleLang={onToggleLang}
        brand={settings.brand_name}
        activePath="/"
        theme="dark"
      />

      <div className="relative z-10 mx-auto max-w-[1400px] px-4 pt-5 pb-12 sm:px-6 sm:pt-8 sm:pb-16 md:px-10">
        {/* Studio technical telemetry strip (coordinates + year) */}
        <div className="font-mono-tech flex flex-wrap items-center justify-between gap-2 border-b border-johelo-paper/10 pb-3 text-[12px] text-johelo-paper/55">
          <span>07.1193° N, 73.1227° W, Bucaramanga</span>
          <span className="hidden items-center gap-4 md:inline-flex">
            <span>Video</span>
            <span>Web</span>
            <span>Identidad</span>
            <span>Empaques</span>
          </span>
          <span className="text-johelo-orange">Johelo 2026</span>
        </div>

        {/* Monumental Wide-Grotesk Hero Headline */}
        <div className="pt-8 pb-8 sm:pt-12 sm:pb-10">
          <h1
            className="font-display m-0 min-w-0 text-[clamp(2rem,6.4vw,5.15rem)] leading-[1.03] font-black tracking-[-0.035em] text-johelo-paper uppercase"
            style={{ overflowWrap: "break-word" }}
          >
            <span className="block">{headlineTop}</span>
            <span className="mt-3 block sm:mt-4">
              <TransformBox className="text-johelo-orange">
                {headlineAccent}
              </TransformBox>
            </span>
          </h1>

          {/* Tight brutalist bottom row: direct value proposition + primary Reunirnos CTA + Joel signature */}
          <div className="mt-7 grid grid-cols-1 items-end gap-6 lg:mt-10 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="space-y-5">
              <p className="m-0 max-w-[54ch] text-[15.5px] leading-[1.55] text-johelo-paper/78 sm:text-[17px]">
                {subline}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/agendar"
                  className="inline-flex min-h-[50px] items-center gap-2.5 rounded-full bg-johelo-orange px-6 text-[14px] font-bold whitespace-nowrap text-johelo-ink no-underline transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <span>{lang === "es" ? "Reunirnos y arrancar" : "Let's meet & launch"}</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href="/planes"
                  className="inline-flex min-h-[50px] items-center gap-2 rounded-full border border-johelo-paper/24 bg-johelo-ink-soft/80 px-5 text-[13.5px] font-semibold whitespace-nowrap text-johelo-paper no-underline transition-colors hover:border-johelo-paper/55"
                >
                  <span>{lang === "es" ? "Planes y cotización rápida" : "Plans & quick quote"}</span>
                </a>
              </div>
            </div>

            {/* Authentic Director Anchor + Triad Marks */}
            <div className="flex items-center justify-between gap-5 border-t border-johelo-paper/10 pt-4 lg:justify-end lg:border-t-0 lg:pt-0">
              <div className="flex items-center gap-3">
                <img
                  src="/media/brand/joel-portrait-sm.webp"
                  alt={settings.owner_name}
                  width={48}
                  height={48}
                  fetchPriority="high"
                  className="h-12 w-12 shrink-0 rounded-full object-cover object-top ring-2 ring-johelo-orange"
                />
                <div className="leading-snug">
                  <span className="block text-[14px] font-bold text-johelo-paper">
                    {settings.owner_name}
                  </span>
                  <span className="font-mono-tech block text-[12px] text-johelo-paper/60">
                    {lang === "es" ? "Dirección Creativa · Trato Directo" : "Creative Direction · Direct Craft"}
                  </span>
                </div>
              </div>
              <div className="hidden text-johelo-paper/75 sm:block">
                <TriadMarks className="h-4 w-4" />
              </div>
            </div>
          </div>
        </div>

        {/* HUGE WIDESCREEN CINEMA SHOWREEL (Camino A — pure work, technical DaVinci frame corners) */}
        {current && (
          <div
            className="mt-2"
            onMouseEnter={() => !hasHeroVideo && setPaused(true)}
            onMouseLeave={() => !hasHeroVideo && setPaused(false)}
          >
            <div className="relative overflow-hidden rounded-[20px] border border-johelo-paper/14 bg-johelo-ink-soft sm:rounded-[26px]">
              {/* Subtle DaVinci viewfinder corners (non-blocking pointer-events-none) */}
              <div
                aria-hidden="true"
                className="font-mono-tech pointer-events-none absolute top-3 right-3 left-3 z-20 flex items-center justify-between text-[11px] text-johelo-paper/75"
              >
                <span className="inline-flex items-center gap-1.5 rounded bg-johelo-ink/75 px-2.5 py-0.5 backdrop-blur-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-johelo-orange" />
                  {hasHeroVideo ? "Showreel en vivo" : `Reel ${String(activeIdx + 1).padStart(2, "0")}/${String(slides.length).padStart(2, "0")}`}
                </span>
                <span className="hidden rounded bg-johelo-ink/75 px-2.5 py-0.5 backdrop-blur-sm sm:inline">
                  24fps · Rec.709
                </span>
              </div>

              <div className="showreel-cinema-frame relative aspect-[16/10] w-full overflow-hidden bg-johelo-ink sm:aspect-[21/9]">
                {hasHeroVideo && parsedHeroVideo ? (
                  parsedHeroVideo.kind === "direct" ? (
                    <video
                      ref={videoRef}
                      src={parsedHeroVideo.src}
                      poster={slides[0]?.cover_image || "/media/projects/ciclico-video.webp"}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      onError={() => setVideoFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <iframe
                      src={
                        parsedHeroVideo.kind === "youtube"
                          ? parsedHeroVideo.heroEmbedUrl
                          : parsedHeroVideo.embedUrl
                      }
                      title={lang === "es" ? "Showreel Johelo Studio" : "Johelo Studio Showreel"}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  )
                ) : (
                  slides.map((sl, idx) => {
                    const isActive = idx === activeIdx;
                    const title = lang === "es" ? sl.title_es : sl.title_en;
                    return (
                      <button
                        key={sl.id}
                        type="button"
                        onClick={() => onInspectProject(sl)}
                        aria-hidden={!isActive}
                        tabIndex={isActive ? 0 : -1}
                        aria-label={
                          lang === "es" ? `Abrir proyecto ${title}` : `Inspect project ${title}`
                        }
                        className={`absolute inset-0 m-0 h-full w-full cursor-pointer border-0 bg-transparent p-0 text-left transition-opacity duration-500 ease-out ${
                          isActive ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"
                        }`}
                      >
                        <img
                          key={isActive ? `active-${sl.id}-${activeIdx}` : sl.id}
                          src={sl.cover_image}
                          srcSet={`${sl.cover_image_sm} 540w, ${sl.cover_image} 1200w`}
                          sizes="(max-width: 768px) 94vw, 1380px"
                          alt={title}
                          width={1280}
                          height={640}
                          fetchPriority={idx === 0 ? "high" : "auto"}
                          decoding="async"
                          onError={(e) => {
                            const el = e.currentTarget;
                            if (!el.dataset.fb) {
                              el.dataset.fb = "1";
                              el.srcset = "";
                              el.src = "/media/projects/ciclico-video.webp";
                            }
                          }}
                          className={`h-full w-full object-cover ${
                            isActive && !paused && !reducedMotion ? "animate-cinema-kenburns" : ""
                          }`}
                        />
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Integrated Technical Cinema Dock BELOW the showreel frame */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-1 text-[13px]">
              <button
                type="button"
                onClick={() => !hasHeroVideo && onInspectProject(current)}
                className="group inline-flex min-h-[38px] cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left text-johelo-paper transition-opacity hover:opacity-90"
              >
                <span className="font-mono-tech text-xs font-bold text-johelo-orange">
                  {hasHeroVideo ? "REEL" : String(activeIdx + 1).padStart(2, "0")}
                </span>
                <span className="font-semibold text-johelo-paper">
                  {hasHeroVideo
                    ? lang === "es"
                      ? "Showreel Johelo Studio"
                      : "Johelo Studio Showreel"
                    : lang === "es"
                    ? current.title_es
                    : current.title_en}
                </span>
                <span className="hidden text-johelo-paper/50 sm:inline">
                  {hasHeroVideo
                    ? lang === "es"
                      ? "Video · Web · Marca"
                      : "Video · Web · Brand"
                    : CATEGORY_LABELS[lang][current.category]}
                </span>
                {!hasHeroVideo && (
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-johelo-paper/55 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-johelo-orange"
                    aria-hidden="true"
                  />
                )}
              </button>

              <div className="flex items-center gap-4">
                {!hasHeroVideo && (
                  <div className="flex items-center gap-1" role="tablist" aria-label="Showreel">
                    {slides.map((sl, idx) => {
                      const active = idx === activeIdx;
                      return (
                        <button
                          key={sl.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveIdx(idx)}
                          className={`font-mono-tech min-h-[34px] min-w-[28px] cursor-pointer border-0 bg-transparent px-1 text-xs font-semibold transition-colors ${
                            active
                              ? "text-johelo-paper underline decoration-johelo-orange decoration-2 underline-offset-4"
                              : "text-johelo-paper/40 hover:text-johelo-paper/80"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </button>
                      );
                    })}
                  </div>
                )}

                {(!hasHeroVideo || parsedHeroVideo?.kind === "direct") && (
                  <button
                    type="button"
                    onClick={toggleShowreelPlayback}
                    aria-label={
                      paused
                        ? lang === "es"
                          ? "Reproducir secuencia"
                          : "Play showreel"
                        : lang === "es"
                        ? "Pausar secuencia"
                        : "Pause showreel"
                    }
                    className="font-mono-tech inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 border-0 bg-transparent px-1 text-[11.5px] font-semibold text-johelo-paper/65 uppercase transition-colors hover:text-johelo-paper"
                  >
                    {paused ? (
                      <>
                        <Play className="h-3.5 w-3.5 text-johelo-orange" aria-hidden="true" />
                        <span>{lang === "es" ? "Play" : "Play"}</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5 text-johelo-paper/65" aria-hidden="true" />
                        <span>{lang === "es" ? "Pausar" : "Pause"}</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default JoheloKineticHero;
