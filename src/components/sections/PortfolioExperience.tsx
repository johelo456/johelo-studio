"use client";

import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useDeviceTier } from "@/hooks/use-device-tier";
import { JoheloLogo } from "@/components/ui/johelo-logo";
import { JoheloKineticHero } from "@/components/ui/johelo-kinetic-hero";
import { MobileDeckHero } from "@/components/ui/mobile-deck-hero";
import { MobileBottomDock } from "@/components/ui/mobile-bottom-dock";
import { DisciplineChapters } from "./DisciplineChapters";
import { MobileReelsViewer, MobileSocialGallery } from "./MobileSocialGallery";
import { EdgeBlurMarqueeHero } from "@/components/ui/edge-blur-marquee-hero";
import { JoheloReviewsMarquee } from "@/components/ui/marquee-01";
import { ChapterTicker, TransformBox, TriadMarks } from "@/components/ui/brutalist-motifs";
import { ProjectCaseModal } from "./ProjectCaseModal";
import { parseVideoUrl } from "@/lib/i18n";
import { scheduleIdleVideoEngineWarmup } from "@/lib/video-prewarm";
import type { Lang, PortfolioPayload, ProjectCategory, ProjectItem } from "@/lib/types";

const LazyScatterList = lazy(() => import("@/components/ui/scatter-list"));

interface PortfolioExperienceProps {
  initialData: PortfolioPayload;
  initialLang?: Lang;
}

/**
 * Johelo Studio Home (`/`): Oscuro Brutalista Cinematográfico
 * 1. Dark Workbench Brutalist Hero + Illustrator Free-Transform Headline + Huge Cinema Showreel
 * 2. Light Paper-Grid Manifesto Cut + Full-Scale Discipline Chapters (inline 9:16 Reels, Web, Identity, Packaging)
 * 3. Dark Elastic Capabilities Workbench (WebGL2 ScatterList PC / Editorial Index Mobile)
 * 4. Futuristic WebGL Liquid Curved Rainbow Tunnel Finale (`EdgeBlurMarqueeHero` Desktop + Mobile)
 * 5. Dark Direct Close + Clean Compact Footer (Zero public Admin link)
 */
export function PortfolioExperience({
  initialData,
  initialLang = "es",
}: PortfolioExperienceProps) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);
  const [activeReelId, setActiveReelId] = useState<string | null>(null);
  const [activeCat, setActiveCat] = useState<"all" | ProjectCategory>("all");

  const device = useDeviceTier(900);
  const { settings, projects, services } = initialData;
  const isEs = lang === "es";

  useEffect(() => {
    try {
      const saved = localStorage.getItem("johelo_lang");
      if (saved === "es" || saved === "en") setLang(saved);
    } catch {
      // ignore
    }
  }, []);

  const handleToggleLang = (next: Lang) => {
    setLang(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem("johelo_lang", next);
    } catch {
      // ignore
    }
  };

  const heroProjects = useMemo(() => {
    const picked = projects.filter((p) => p.show_in_hero !== 0);
    return picked.length ? picked : projects;
  }, [projects]);

  // All playable reels (9:16 vertical videos first, then other videos) for the fullscreen mobile Reels swipe viewer
  const videoReels = useMemo(() => {
    const withVideo = projects.filter((p) => Boolean(parseVideoUrl(p.video_url)));
    const vertical = withVideo.filter((p) => p.video_aspect === "9:16" || p.category === "video");
    const rest = withVideo.filter((p) => !vertical.some((v) => v.id === p.id));
    return [...vertical, ...rest];
  }, [projects]);

  useEffect(() => {
    scheduleIdleVideoEngineWarmup(settings.hero_video_url || videoReels[0]?.video_url);
  }, [settings.hero_video_url, videoReels]);

  const scrollToMobileGallery = () => {
    const el = document.getElementById("galeria-movil") || document.getElementById("trabajos");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleOpenReels = (project: ProjectItem) => {
    if (videoReels.some((r) => r.id === project.id)) {
      setActiveReelId(project.id);
      return;
    }
    setActiveProject(project);
  };

  const scatterItems = useMemo(
    () =>
      services.map((s) => ({
        id: s.id,
        title: isEs ? s.title_es : s.title_en,
        note: isEs ? s.price_hint_es : s.price_hint_en,
        category: s.category,
      })),
    [services, isEs]
  );

  const filteredMobileServices = useMemo(
    () =>
      activeCat === "all"
        ? scatterItems
        : scatterItems.filter((s) => s.category === activeCat),
    [scatterItems, activeCat]
  );

  const marqueeRows = useMemo(() => {
    const picked = projects.filter((p) => p.show_in_marquee !== 0);
    const source = picked.length ? picked : projects;
    const imgs = source.map((p) => ({
      src: device.tier === "lite" || device.isCompact ? p.cover_image_sm || p.cover_image : p.cover_image,
      alt: isEs ? p.title_es : p.title_en,
    }));
    const safe = imgs.length
      ? imgs
      : [{ src: "/media/projects/kinedzu-box-sm.webp", alt: "Johelo Studio" }];
    return [
      safe,
      [...safe.slice(2), ...safe.slice(0, 2)],
      [...safe.slice(4), ...safe.slice(0, 4)],
    ];
  }, [projects, isEs, device.tier, device.isCompact]);

  return (
    <div className="min-h-screen w-full bg-johelo-ink text-johelo-paper">
      {/* BAND 1A (MOBILE ONLY < 768px): OPTION A — ANAMORPHIC 3D FANNED TACTILE DECK HERO */}
      <MobileDeckHero
        lang={lang}
        onToggleLang={handleToggleLang}
        settings={settings}
        projects={projects}
        onInspectProject={setActiveProject}
        onOpenReels={handleOpenReels}
        onJumpToGallery={scrollToMobileGallery}
        reducedMotion={device.reducedMotion}
      />

      {/* BAND 1B (DESKTOP >= 768px): DARK BRUTALIST CINEMA HERO + HUGE SHOWREEL (UNTOUCHED) */}
      <div className="hidden md:block">
        <JoheloKineticHero
          lang={lang}
          onToggleLang={handleToggleLang}
          settings={settings}
          projects={heroProjects}
          onInspectProject={setActiveProject}
          reducedMotion={device.reducedMotion}
        />
      </div>

      {/* BAND 2A (MOBILE ONLY < 768px): SOCIAL 2-COL GALLERY + FULLSCREEN REELS ENTRY */}
      <MobileSocialGallery
        projects={projects}
        lang={lang}
        onInspectProject={setActiveProject}
        onOpenReels={handleOpenReels}
      />

      {/* BAND 2B (DESKTOP >= 768px): PAPER-GRID MANIFESTO + FULL-SCALE DISCIPLINE CHAPTERS (UNTOUCHED) */}
      <div className="hidden md:block">
        <DisciplineChapters
          projects={projects}
          lang={lang}
          onInspectProject={setActiveProject}
        />
      </div>

      {/* BAND 3: CAPABILITIES WORKBENCH */}
      <section id="servicios" className="w-full border-t border-johelo-paper/10 bg-johelo-ink text-johelo-paper">
        {!device.isCompact && device.tier === "full" ? (
          <Suspense
            fallback={
              <div className="mx-auto max-w-[1400px] px-10 py-16">
                <h2 className="font-display m-0 text-4xl font-black text-johelo-paper uppercase">
                  {isEs ? "CAPACIDADES DEL ESTUDIO." : "STUDIO CAPABILITIES."}
                </h2>
              </div>
            }
          >
            <LazyScatterList
              items={scatterItems}
              tier="full"
              listLabel={isEs ? "Ordenado" : "Ordered"}
              scatterLabel={isEs ? "Dispersar" : "Scatter"}
              shuffleLabel={isEs ? "Mezclar" : "Shuffle"}
              selectHint={
                isEs
                  ? "Haz clic en cualquier servicio para reunirnos o toca el fondo para mezclar"
                  : "Click any capability to meet or tap the dark canvas to scatter"
              }
              onSelectItem={(it) => {
                window.location.href = `/agendar?service=${encodeURIComponent(it.title)}`;
              }}
            >
              <h2
                className="font-display m-0 min-w-0 text-[clamp(2rem,4vw,3.2rem)] leading-[1.03] font-black tracking-[-0.03em] text-johelo-paper uppercase"
                style={{ overflowWrap: "break-word" }}
              >
                {isEs ? "QUÉ HACEMOS POR TU MARCA." : "WHAT WE BUILD FOR YOU."}
              </h2>
            </LazyScatterList>
          </Suspense>
        ) : (
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2
                className="font-display m-0 min-w-0 text-[clamp(1.65rem,6.5vw,2.5rem)] leading-[1.04] font-black tracking-[-0.03em] uppercase"
                style={{ overflowWrap: "break-word" }}
              >
                {isEs ? "QUÉ HACEMOS" : "WHAT WE CRAFT"}
              </h2>
              <a
                href="/planes"
                className="inline-flex min-h-[40px] items-center gap-1 text-[13px] font-bold text-johelo-orange no-underline hover:underline"
              >
                <span>{isEs ? "Ver planes" : "See plans"}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
              {(
                [
                  ["all", isEs ? "Todo" : "All"],
                  ["video", isEs ? "Video" : "Video"],
                  ["web", isEs ? "Web" : "Web"],
                  ["identity", isEs ? "Marca" : "Brand"],
                  ["packaging", isEs ? "Empaques" : "Print"],
                ] as const
              ).map(([cat, lbl]) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCat(cat)}
                  className={`min-h-[38px] shrink-0 cursor-pointer rounded-full px-4 text-xs font-bold whitespace-nowrap transition-colors ${
                    activeCat === cat
                      ? "bg-johelo-orange text-johelo-ink"
                      : "border border-johelo-paper/16 bg-transparent text-johelo-paper/75"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="mt-5 divide-y divide-johelo-paper/12 border-y border-johelo-paper/12">
              {filteredMobileServices.map((item, idx) => (
                <a
                  key={item.id}
                  href={`/agendar?service=${encodeURIComponent(item.title)}`}
                  className="group flex min-h-[64px] items-center justify-between gap-4 py-4 text-johelo-paper no-underline transition-colors hover:text-johelo-orange"
                >
                  <div className="flex min-w-0 items-baseline gap-3.5">
                    <span className="font-mono-tech w-6 shrink-0 text-xs font-bold text-johelo-orange">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[16px] font-bold tracking-[-0.015em]">
                        {item.title}
                      </span>
                      {item.note && (
                        <span className="mt-0.5 block text-[12.5px] text-johelo-paper/58">
                          {item.note}
                        </span>
                      )}
                    </div>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-johelo-paper/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-johelo-orange"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* BAND 4: FUTURISTIC WEBGL LIQUID TUNNEL FINALE (Desktop + Mobile) */}
      <section className="w-full overflow-hidden border-y border-johelo-ink/12 bg-johelo-paper text-johelo-ink">
        <EdgeBlurMarqueeHero
          rowImages={marqueeRows}
          rows={3}
          speed={device.isCompact ? 24 : 34}
          draggable={!device.isCompact}
          hoverPause
          forceFlat={device.tier === "lite"}
          cardWidth={310}
          cardHeight={220}
          phoneCardWidth={146}
          phoneCardHeight={106}
          sharp={device.isCompact ? 34 : 50}
          curve={device.isCompact ? 96 : 86}
          depth={device.isCompact ? 68 : 66}
          blur={device.isCompact ? 13 : 16}
          stretch={device.isCompact ? 128 : 132}
          smear={device.isCompact ? 50 : 52}
          rainbow={device.isCompact ? 76 : 74}
          wobble={device.isCompact ? 14 : 18}
          background="#f5efe4"
          backdrop
          backdropShape="oval"
          backdropWidth={device.isCompact ? 94 : 62}
          backdropHeight={device.isCompact ? 66 : 64}
          backdropSoftness={device.isCompact ? 46 : 42}
          backdropOpacity={device.isCompact ? 92 : 90}
          backdropBlur={device.isCompact ? 8 : 10}
          backdropColor="#f5efe4"
          headlineColor="#0e0c0a"
          subheadlineColor="#4a433c"
          buttonColor="#ff6a00"
          buttonTextColor="#0e0c0a"
          className="min-h-[500px] sm:min-h-[640px]"
        >
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="text-johelo-orange-deep">
              <TriadMarks className="h-4 w-4" />
            </div>

            <h2 className="font-display m-0 max-w-[17ch] text-[clamp(1.65rem,4.3vw,3.3rem)] leading-[1.03] font-black tracking-[-0.03em] text-johelo-ink uppercase">
              {isEs ? "¿LISTO PARA SACAR TU PROYECTO?" : "READY TO LAUNCH YOUR BRAND?"}
            </h2>

            <p className="m-0 max-w-[44ch] text-[14.5px] leading-relaxed font-medium text-johelo-ink/75 sm:text-[15.5px]">
              {isEs
                ? "Cuéntame tu idea en una reunión directa o pide una cotización rápida ajustada a tu presupuesto real."
                : "Tell me your idea in a direct meeting or request a fast quote tailored to your real budget."}
            </p>

            <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
              <a
                href="/agendar"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-johelo-orange px-6 text-[13.5px] font-bold whitespace-nowrap text-johelo-ink no-underline transition-transform hover:-translate-y-0.5"
              >
                <span>{isEs ? "Reunirnos ahora" : "Let's meet"}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="/planes#cotizar"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full border-2 border-johelo-ink/25 bg-johelo-paper/90 px-5 text-[13px] font-bold whitespace-nowrap text-johelo-ink no-underline transition-colors hover:bg-johelo-ink hover:text-johelo-paper"
              >
                <span>{isEs ? "Cotización rápida" : "Quick quote"}</span>
              </a>
            </div>
          </div>
        </EdgeBlurMarqueeHero>
      </section>

      {/* BAND 4.5: VERIFIED GOOGLE REVIEWS MARQUEE (Auto-activates at >= 10 real reviews, shuffled randomly) */}
      <JoheloReviewsMarquee state={initialData.reviews} lang={lang} />

      {/* BAND 5: DIRECT HUMAN CLOSE + COMPACT FOOTER (ZERO PUBLIC ADMIN LINK) */}
      <ChapterTicker
        items={
          isEs
            ? ["JOHELO STUDIO", "TRATO DIRECTO", "BUCARAMANGA & GLOBAL", "SIN INTERMEDIARIOS"]
            : ["JOHELO STUDIO", "DIRECT CRAFT", "COLOMBIA & WORLDWIDE", "ZERO AGENCY BLOAT"]
        }
        tone="orange"
      />

      <section className="bg-workbench-dark w-full py-16 text-johelo-paper sm:py-24">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-8 px-4 sm:px-6 md:grid-cols-[120px_1fr_auto] md:px-10">
          <img
            src="/media/brand/joel-portrait-sm.webp"
            alt={settings.owner_name}
            width={116}
            height={116}
            className="h-24 w-24 rounded-full object-cover object-top ring-2 ring-johelo-orange md:h-28 md:w-28"
          />

          <div className="min-w-0">
            <h2
              className="font-display m-0 text-[clamp(1.45rem,3.4vw,2.45rem)] leading-[1.08] font-black tracking-[-0.025em] uppercase"
              style={{ overflowWrap: "break-word" }}
            >
              {isEs ? (
                <>
                  CERO AGENCIAS LENTAS.{" "}
                  <TransformBox className="text-johelo-orange">HABLAS CONMIGO.</TransformBox>
                </>
              ) : (
                <>
                  ZERO BLOAT.{" "}
                  <TransformBox className="text-johelo-orange">YOU WORK WITH ME.</TransformBox>
                </>
              )}
            </h2>
            <p className="mt-3 mb-0 max-w-[52ch] text-[15px] leading-relaxed text-johelo-paper/68">
              {isEs
                ? `${settings.owner_name} · Trato directo. Reunión presencial en Bucaramanga o videollamada a cualquier país.`
                : `${settings.owner_name} · Direct craft. In-person meetings in Bucaramanga or video calls worldwide.`}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 md:flex-col">
            <a
              href="/agendar"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-johelo-orange px-6 text-sm font-bold whitespace-nowrap text-johelo-ink no-underline transition-opacity hover:opacity-92"
            >
              <span>{isEs ? "Reunirnos" : "Let's meet"}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
            <a
              href="/planes"
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-johelo-paper/20 px-6 text-sm font-semibold whitespace-nowrap text-johelo-paper no-underline transition-colors hover:border-johelo-paper/50"
            >
              <span>{isEs ? "Ver planes" : "View plans"}</span>
            </a>
          </div>
        </div>
      </section>

      <footer className="w-full border-t border-johelo-paper/10 bg-johelo-footer pt-7 pb-24 text-johelo-paper/62 md:pb-7">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 text-xs sm:px-6 md:px-10">
          <div className="flex items-center gap-2.5">
            <JoheloLogo className="h-6 w-auto text-johelo-orange" />
            <span className="font-display text-[13px] font-extrabold tracking-[-0.02em] text-johelo-paper">
              {settings.brand_name}
            </span>
            <span className="font-mono-tech text-[11px] opacity-60">
              · {isEs ? settings.city_es : settings.city_en}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium">
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-johelo-paper/75 no-underline hover:text-johelo-orange"
            >
              Instagram
            </a>
            <a
              href={settings.behance_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-johelo-paper/75 no-underline hover:text-johelo-orange"
            >
              Behance
            </a>
            <a href="/servicios/edicion-video-bucaramanga" className="text-johelo-paper/75 no-underline hover:text-johelo-orange">
              {isEs ? "Video & Reels" : "Video & Reels"}
            </a>
            <a href="/servicios/diseno-web-bucaramanga" className="text-johelo-paper/75 no-underline hover:text-johelo-orange">
              {isEs ? "Páginas Web" : "Web Design"}
            </a>
            <a href="/servicios/identidad-empaques-bucaramanga" className="text-johelo-paper/75 no-underline hover:text-johelo-orange">
              {isEs ? "Marca & Empaques" : "Brand & Print"}
            </a>
            <a href="/planes" className="text-johelo-paper/75 no-underline hover:text-johelo-orange">
              {isEs ? "Planes" : "Plans"}
            </a>
            <a href="/agendar" className="text-johelo-paper/75 no-underline hover:text-johelo-orange">
              {isEs ? "Reunirnos" : "Meet"}
            </a>
            <a href="/privacidad" className="text-johelo-paper/65 no-underline hover:text-johelo-orange">
              {isEs ? "Privacidad" : "Privacy"}
            </a>
          </div>
        </div>
      </footer>

      <ProjectCaseModal
        project={activeProject}
        lang={lang}
        onClose={() => setActiveProject(null)}
        onRequestSimilar={(serviceLabel) => {
          window.location.href = `/agendar?service=${encodeURIComponent(serviceLabel)}`;
        }}
      />

      <MobileReelsViewer
        reels={videoReels}
        initialProjectId={activeReelId}
        lang={lang}
        onClose={() => setActiveReelId(null)}
        onInspectDetails={(proj) => setActiveProject(proj)}
      />

      <MobileBottomDock
        lang={lang}
        activePath="/"
        onGalleryTap={scrollToMobileGallery}
      />
    </div>
  );
}

export default PortfolioExperience;
