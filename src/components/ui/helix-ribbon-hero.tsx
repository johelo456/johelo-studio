"use client";

import * as React from "react";
import { ArrowUpRight, Play } from "lucide-react";
import { JoheloLogo } from "./johelo-logo";
import { CATEGORY_LABELS } from "@/lib/i18n";
import type { Lang, ProjectItem } from "@/lib/types";

/**
 * JoheloHelixHero — adapted from HelixRibbonHero for Johelo Studio.
 *
 * - On capable desktop screens (`tier === "full"`): renders the signature
 *   scroll-pinned 3D helix showcase (shortened to 3.1 screens for zero scroll
 *   fatigue) with Joel's real studio portrait, clickable closing grid cards
 *   that open the case-study modal, and bilingual navigation + ES/EN toggle.
 * - On phones & low-memory/older devices (`tier === "lite"`): renders an
 *   instant pure-CSS editorial hero + native horizontal `scroll-snap` project
 *   showcase using lightweight ~15-25 KB WebP thumbnails (zero 96-slice 3D DOM,
 *   zero per-frame blur filters).
 */

export interface JoheloHelixHeroProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  tier: "lite" | "full";
  greeting: string;
  name: string;
  brand: string;
  portrait: string;
  portraitSm: string;
  portraitAlt: string;
  bio: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel: string;
  scrollHint: string;
  mobileHint: string;
  badgeLocal: string;
  tapToInspect: string;
  navLabels: { work: string; services: string; about: string; book: string };
  projects: ProjectItem[];
  onSelectProject: (project: ProjectItem) => void;
  background?: string;
  foreground?: string;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);

const PHASE = {
  bio: [0, 0.08],
  split: [0.08, 0.36],
  helix: [0.02, 0.62],
  grid: [0.54, 0.68],
  gridStagger: 0.025,
  gridScroll: [0.82, 1],
  calmOut: [0.04, 0.2],
  calmIn: [0.42, 0.58],
};

const HELIX = { perTurn: 7, slices: 4, pitch: 1.34, tiltZ: -17, tiltX: -9 };

function headlineMotion(p: number) {
  const t = easeInOut(seg(p, PHASE.split[0], PHASE.split[1]));
  return { l1: t, l2: -t, gone: t >= 1 };
}

function helixMotion(p: number) {
  const t = seg(p, PHASE.helix[0], PHASE.helix[1]);
  return {
    rise: easeSine(t) * 0.35 + t * 0.65,
    spin: -0.85 * Math.PI + t * 2.1 * Math.PI,
    t,
  };
}

function gridCardMotion(p: number, i: number) {
  const a = PHASE.grid[0] + i * PHASE.gridStagger;
  return easeOut(seg(p, a, a + (PHASE.grid[1] - PHASE.grid[0])));
}

function gridScrollMotion(p: number) {
  return easeInOut(seg(p, PHASE.gridScroll[0], PHASE.gridScroll[1]));
}

const px = (v: number) => v.toFixed(2) + "px";

const DESKTOP_CSS = [
  ".hrh-root{position:relative;width:100%;isolation:isolate}",
  ".hrh-root img{max-width:none;display:block}",
  ".hrh-stage{position:sticky;top:0;overflow:hidden;color:var(--hrh-fg);background:var(--hrh-bg);--hrh-g:clamp(16px,2.4vw,36px);font-family:'Inter Tight',ui-sans-serif,system-ui,sans-serif}",
  ".hrh-view{position:absolute;inset:0;perspective-origin:50% 50%;pointer-events:none}",
  ".hrh-scene{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d}",
  ".hrh-screw,.hrh-group{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}",
  ".hrh-slice{position:absolute;left:0;top:0;transform-origin:0 0;background-repeat:no-repeat;backface-visibility:hidden}",
  ".hrh-line{position:absolute;left:0;top:0;white-space:nowrap;font-family:Anton,Impact,'Arial Narrow',sans-serif;font-weight:400;line-height:1;letter-spacing:-0.005em;text-transform:uppercase}",
  ".hrh-ch{display:inline-block}",
  ".hrh-port{position:absolute;left:0;top:0;overflow:hidden;background:#1c1c1c;border-radius:10px;box-shadow:0 16px 40px rgba(0,0,0,.22)}",
  ".hrh-root:not([data-ready=true]) .hrh-view,.hrh-root:not([data-ready=true]) .hrh-count,.hrh-root:not([data-ready=true]) .hrh-fade{visibility:hidden}",
  ".hrh-root[data-ready=true] .hrh-ch{animation:hrh-rise .7s cubic-bezier(.2,.75,.2,1) both}",
  ".hrh-root[data-ready=true] .hrh-port{animation:hrh-port .8s cubic-bezier(.2,.75,.2,1) .32s both}",
  ".hrh-port img{width:100%;height:100%;object-fit:cover;object-position:top}",
  ".hrh-root[data-ready=true] .hrh-fade{animation:hrh-fade .7s ease-out .45s both}",
  ".hrh-foot{position:absolute;left:0;right:0;bottom:0;z-index:4;display:flex;align-items:flex-end;justify-content:space-between;gap:24px;padding:var(--hrh-g)}",
  ".hrh-bio{margin:0;max-width:29em;font-size:clamp(15px,1.25vw,19px);font-weight:600;line-height:1.3;letter-spacing:-0.01em}",
  ".hrh-hint{font-size:13px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;line-height:1;white-space:nowrap}",
  ".hrh-count{position:absolute;left:0;top:0;z-index:3;font-size:13px;font-weight:700;letter-spacing:.02em;line-height:1;white-space:nowrap}",
  ".hrh-grid{position:absolute;inset:0;z-index:5;pointer-events:none}",
  ".hrh-card{position:absolute;left:0;top:0;opacity:0;pointer-events:none;background:none;border:none;padding:0;text-align:left;color:inherit;cursor:pointer}",
  ".hrh-card[data-clickable=true]{pointer-events:auto}",
  ".hrh-card-img{position:relative;overflow:hidden;background:#141418;border-radius:12px;box-shadow:0 18px 40px rgba(0,0,0,.22);transition:transform .28s ease}",
  ".hrh-card[data-clickable=true]:hover .hrh-card-img{transform:translateY(-4px)}",
  ".hrh-card-img img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover}",
  ".hrh-cap{display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:10px;font-size:12px;font-weight:700;letter-spacing:.02em;line-height:1.15}",
  "@keyframes hrh-rise{from{transform:translateY(55%);opacity:0}to{transform:none;opacity:1}}",
  "@keyframes hrh-port{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0 0)}}",
  "@keyframes hrh-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}",
  "@media (prefers-reduced-motion:reduce){.hrh-root[data-ready=true] .hrh-ch,.hrh-root[data-ready=true] .hrh-port,.hrh-root[data-ready=true] .hrh-fade{animation:none}}",
].join("\n");

function TopNavbar({
  brand,
  lang,
  onToggleLang,
  navLabels,
  ctaLabel,
  ctaHref,
  background,
}: {
  brand: string;
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  navLabels: { work: string; services: string; about: string; book: string };
  ctaLabel: string;
  ctaHref: string;
  background: string;
}) {
  return (
    <nav
      className="relative z-20 flex w-full items-center justify-between gap-2 px-4 py-3.5 sm:px-6 md:px-9"
      style={{ background }}
      aria-label="Primary navigation"
    >
      <a
        href="#top"
        className="inline-flex min-h-[44px] items-center gap-2.5 text-[#f7f3ec] no-underline transition-opacity hover:opacity-85"
      >
        <JoheloLogo className="h-7 w-auto sm:h-8" />
        <span className="text-[13px] font-bold tracking-[0.04em] uppercase sm:text-sm">
          {brand}
        </span>
      </a>

      <div className="hidden items-center gap-5 text-[13px] font-semibold tracking-[0.02em] text-[#f7f3ec]/90 lg:flex">
        <a href="#proyectos" className="no-underline transition-opacity hover:opacity-70">
          {navLabels.work}
        </a>
        <a href="#servicios" className="no-underline transition-opacity hover:opacity-70">
          {navLabels.services}
        </a>
        <a href="#estudio" className="no-underline transition-opacity hover:opacity-70">
          {navLabels.about}
        </a>
        <a href="#agenda" className="no-underline transition-opacity hover:opacity-70">
          {navLabels.book}
        </a>
      </div>

      <div className="flex items-center gap-2">
        <div
          className="inline-flex rounded-full border border-[#f7f3ec]/30 bg-black/15 p-0.5 text-[11px] font-bold"
          role="group"
          aria-label="Language"
        >
          <button
            type="button"
            onClick={() => onToggleLang("es")}
            aria-pressed={lang === "es"}
            className={`min-h-[32px] min-w-[34px] rounded-full px-2 transition-colors ${
              lang === "es"
                ? "bg-[#f7f3ec] text-[#0b0b0d]"
                : "text-[#f7f3ec]/85 hover:text-[#f7f3ec]"
            }`}
          >
            ES
          </button>
          <button
            type="button"
            onClick={() => onToggleLang("en")}
            aria-pressed={lang === "en"}
            className={`min-h-[32px] min-w-[34px] rounded-full px-2 transition-colors ${
              lang === "en"
                ? "bg-[#f7f3ec] text-[#0b0b0d]"
                : "text-[#f7f3ec]/85 hover:text-[#f7f3ec]"
            }`}
          >
            EN
          </button>
        </div>

        <a
          href={ctaHref}
          className="hidden min-h-[40px] items-center justify-center rounded-full bg-[#0b0b0d] px-4 py-2 text-xs font-bold tracking-[0.02em] text-[#f7f3ec] no-underline transition-transform hover:-translate-y-0.5 sm:inline-flex"
        >
          {ctaLabel}
        </a>
      </div>
    </nav>
  );
}

/**
 * Lite / Mobile Hero: zero 3D slices, zero WebGL, instant paint even on old 3G phones.
 */
function LiteEditorialHero(props: JoheloHelixHeroProps) {
  const {
    lang,
    onToggleLang,
    greeting,
    name,
    brand,
    portraitSm,
    portraitAlt,
    bio,
    ctaLabel,
    ctaHref,
    secondaryCtaLabel,
    mobileHint,
    badgeLocal,
    tapToInspect,
    navLabels,
    projects,
    onSelectProject,
    background = "#f04e18",
    foreground = "#f7f3ec",
  } = props;

  const tiles = projects.slice(0, 6);

  return (
    <section
      id="top"
      className="relative w-full overflow-hidden"
      style={{ backgroundColor: background, color: foreground }}
    >
      <TopNavbar
        brand={brand}
        lang={lang}
        onToggleLang={onToggleLang}
        navLabels={navLabels}
        ctaLabel={ctaLabel}
        ctaHref={ctaHref}
        background={background}
      />

      <div className="mx-auto max-w-6xl px-4 pt-5 pb-10 sm:px-6 sm:pt-8 md:px-9 md:pb-14">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[1fr_240px]">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-black/15 px-3 py-1 text-xs font-semibold text-[#f7f3ec]">
              <span className="h-2 w-2 rounded-full bg-[#16c784]" aria-hidden="true" />
              {badgeLocal}
            </p>

            <div className="flex items-end gap-3.5 sm:gap-5">
              <h1 className="font-display m-0 text-[clamp(3.15rem,14vw,5.6rem)] leading-[0.9] font-normal tracking-[-0.01em] uppercase">
                <span className="block">{greeting}</span>
                <span className="block">{name}</span>
              </h1>
              <div className="mb-1 h-[96px] w-[76px] shrink-0 overflow-hidden rounded-xl bg-[#16161a] shadow-lg ring-2 ring-[#f7f3ec]/25 sm:h-[126px] sm:w-[100px] md:hidden">
                <img
                  src={portraitSm}
                  alt={portraitAlt}
                  width={320}
                  height={400}
                  fetchPriority="high"
                  decoding="async"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed font-medium text-[#f7f3ec]/95 sm:text-base">
              {bio}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={ctaHref}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#0b0b0d] px-6 py-3 text-sm font-bold text-[#f7f3ec] no-underline shadow-md transition-transform active:scale-[0.98]"
              >
                {ctaLabel}
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#proyectos"
                className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#f7f3ec]/45 px-5 py-3 text-sm font-semibold text-[#f7f3ec] no-underline transition-colors hover:bg-black/10"
              >
                {secondaryCtaLabel}
              </a>
            </div>
          </div>

          <div className="hidden overflow-hidden rounded-2xl bg-[#16161a] shadow-xl ring-2 ring-[#f7f3ec]/20 md:block">
            <img
              src={props.portrait}
              alt={portraitAlt}
              width={640}
              height={800}
              fetchPriority="high"
              decoding="async"
              className="aspect-[4/5] w-full object-cover object-top"
            />
          </div>
        </div>

        {/* Native ultra-smooth project showcase strip (snap carousel on mobile, clean grid on tablet+) */}
        <div id="proyectos" className="mt-9 border-t border-[#f7f3ec]/20 pt-6">
          <div className="mb-3.5 flex items-center justify-between gap-3 text-xs font-bold tracking-wide text-[#f7f3ec]/90 uppercase">
            <span>{mobileHint}</span>
            <span>{tiles.length} / {projects.length}</span>
          </div>

          <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
            {tiles.map((project) => {
              const title = lang === "es" ? project.title_es : project.title_en;
              const cat = CATEGORY_LABELS[lang][project.category];
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onSelectProject(project)}
                  className="group w-[82vw] max-w-[320px] shrink-0 snap-start rounded-2xl bg-[#0b0b0d]/22 p-2.5 text-left transition-colors hover:bg-[#0b0b0d]/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f7f3ec] sm:w-auto sm:max-w-none"
                >
                  <div className="relative aspect-[3/2] w-full overflow-hidden rounded-xl bg-[#141418]">
                    <img
                      src={project.cover_image_sm || project.cover_image}
                      alt={title}
                      width={540}
                      height={360}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {project.category === "video" && (
                      <span className="absolute right-2.5 bottom-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0b0b0d]/85 text-[#f7f3ec]">
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                    <span className="truncate text-sm font-bold text-[#f7f3ec]">{title}</span>
                    <span className="shrink-0 text-[11px] font-semibold text-[#f7f3ec]/80">
                      {cat}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <p className="mt-2 text-xs text-[#f7f3ec]/80">{tapToInspect}</p>
        </div>
      </div>
    </section>
  );
}

export function JoheloHelixHero(props: JoheloHelixHeroProps) {
  const {
    tier,
    lang,
    onToggleLang,
    greeting,
    name,
    brand,
    portrait,
    portraitAlt,
    bio,
    ctaLabel,
    ctaHref,
    scrollHint,
    tapToInspect,
    navLabels,
    projects,
    onSelectProject,
    background = "#f04e18",
    foreground = "#f7f3ec",
  } = props;

  if (tier === "lite") {
    return <LiteEditorialHero {...props} />;
  }

  return (
    <DesktopHelixHero
      lang={lang}
      onToggleLang={onToggleLang}
      greeting={greeting}
      name={name}
      brand={brand}
      portrait={portrait}
      portraitAlt={portraitAlt}
      bio={bio}
      ctaLabel={ctaLabel}
      ctaHref={ctaHref}
      scrollHint={scrollHint}
      tapToInspect={tapToInspect}
      navLabels={navLabels}
      projects={projects}
      onSelectProject={onSelectProject}
      background={background}
      foreground={foreground}
    />
  );
}

function DesktopHelixHero({
  lang,
  onToggleLang,
  greeting,
  name,
  brand,
  portrait,
  portraitAlt,
  bio,
  ctaLabel,
  ctaHref,
  scrollHint,
  tapToInspect,
  navLabels,
  projects,
  onSelectProject,
  background = "#f04e18",
  foreground = "#f7f3ec",
}: Omit<JoheloHelixHeroProps, "tier" | "portraitSm" | "secondaryCtaLabel" | "mobileHint" | "badgeLocal">) {
  const rootRef = React.useRef<HTMLElement | null>(null);
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const viewRef = React.useRef<HTMLDivElement | null>(null);
  const groupRef = React.useRef<HTMLDivElement | null>(null);
  const screwRef = React.useRef<HTMLDivElement | null>(null);
  const l1Ref = React.useRef<HTMLHeadingElement | null>(null);
  const l2Ref = React.useRef<HTMLDivElement | null>(null);
  const portRef = React.useRef<HTMLDivElement | null>(null);
  const countRef = React.useRef<HTMLDivElement | null>(null);
  const footRef = React.useRef<HTMLDivElement | null>(null);
  const gridRef = React.useRef<HTMLDivElement | null>(null);

  // Fill up to 12 helix slots cleanly by cycling available real projects
  const filledRibbon = React.useMemo(() => {
    const base = projects.length > 0 ? projects : [];
    const out: ProjectItem[] = [];
    for (let i = 0; i < Math.min(12, Math.max(6, base.length * 2)); i++) {
      if (base.length) out.push(base[i % base.length]);
    }
    return out.slice(0, 12).reverse();
  }, [projects]);

  const tiles = React.useMemo(() => projects.slice(0, 6), [projects]);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    let live = true;
    const go = () => live && setReady(true);
    const fonts = typeof document !== "undefined" ? document.fonts : undefined;
    const t = window.setTimeout(go, 1500);
    if (fonts) {
      Promise.all([fonts.load("400 100px Anton"), fonts.load("700 13px 'Inter Tight'")])
        .catch(() => undefined)
        .then(go);
    } else go();
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, []);

  React.useEffect(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    const view = viewRef.current;
    const group = groupRef.current;
    const screw = screwRef.current;
    const l1 = l1Ref.current;
    const l2 = l2Ref.current;
    const port = portRef.current;
    const countEl = countRef.current;
    const foot = footRef.current;
    const grid = gridRef.current;
    if (!ready || !root || !stage || !view || !group || !screw || !l1 || !l2 || !port || !countEl || !foot || !grid) {
      return;
    }

    const slices = Array.from(screw.children) as HTMLDivElement[];
    const cards = Array.from(grid.children) as HTMLButtonElement[];
    const n = filledRibbon.length;
    const S = HELIX.slices;

    const L = {
      W: 0,
      H: 0,
      R: 0,
      cw: 0,
      ch: 0,
      pitch: 0,
      dTheta: 0,
      persp: 0,
      zHead: 0,
      cols: 3,
      slot: [] as { x: number; y: number }[],
      tw: 0,
      th: 0,
      gridH: 0,
      top: 0,
      g: 0,
    };

    const layout = () => {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      if (!W || !H) return;
      L.W = W;
      L.H = H;
      const g = parseFloat(getComputedStyle(foot).paddingLeft) || 28;
      L.g = g;

      const U = Math.max(Math.min(W, H * 1.6), H * 0.62);
      L.cw = U * 0.4;
      L.ch = L.cw / 1.5;
      L.dTheta = (Math.PI * 2) / HELIX.perTurn;
      L.R = L.cw / L.dTheta;
      L.pitch = L.ch * HELIX.pitch;
      L.persp = U * 1.05;
      view.style.perspective = px(L.persp);

      const sw = 2 * L.R * Math.sin(L.dTheta / S / 2);
      const dy = (L.pitch * (L.dTheta / S)) / (Math.PI * 2);
      const skew = (Math.atan2(dy, sw) * 180) / Math.PI;

      for (let k = 0; k < slices.length; k++) {
        const back = k % 2;
        const i = Math.floor(k / (2 * S));
        const j = Math.floor(k / 2) % S;
        const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S);
        const y = -(L.pitch * a) / (Math.PI * 2);
        const el = slices[k];
        el.style.width = px(sw + 2);
        el.style.height = px(L.ch);
        el.style.backgroundSize = px(sw * S) + " " + px(L.ch);
        el.style.backgroundPosition = px(1 - (back ? S - 1 - j : j) * sw) + " 0px";
        el.style.transform =
          "rotateY(" +
          ((a * 180) / Math.PI).toFixed(3) +
          "deg) translate3d(" +
          px(-sw / 2 - 1) +
          "," +
          px(y - L.ch / 2 + dy / 2) +
          "," +
          px(L.R) +
          ") skewY(" +
          (-skew).toFixed(3) +
          "deg)" +
          (back ? " translateX(" + px(sw + 2) + ") rotateY(180deg)" : "");
      }

      L.zHead = -L.R * 0.45;
      const s = L.persp / (L.persp - L.zHead);
      l1.style.fontSize = "100px";
      l2.style.fontSize = "100px";
      const w1 = l1.offsetWidth;
      const w2 = l2.offsetWidth;
      const cap = 0.86;
      const base = 0.925;
      const lead1 = l1.querySelector("[data-lead]") as HTMLElement | null;
      const o2 = lead1 ? lead1.offsetWidth / 100 : 0.5;
      const pw = cap * 0.8;
      const gap = 0.06;
      const lg = cap * 0.1;
      const bw = Math.max(w1 / 100 + gap + pw, o2 + w2 / 100);
      const bh = cap * 2 + lg;
      const f = Math.min((0.78 * W) / bw, (0.46 * H) / bh);
      const capH = cap * f;
      const left = -(bw * f) / 2 + W * 0.015;
      const topY = H * -0.05 - (bh * f) / 2;

      const place = (el: HTMLElement, x: number, capTop: number) => {
        el.style.fontSize = px(f / s);
        el.dataset.x = String(x / s);
        el.dataset.y = String((capTop - base * f + capH) / s);
      };
      place(l1, left, topY);
      place(l2, left + o2 * f, topY + capH + lg * f);
      port.style.width = px((pw * f) / s);
      port.style.height = px(capH / s);
      port.dataset.x = String((left + (w1 / 100 + gap) * f) / s);
      port.dataset.y = String(topY / s);

      const ch = countEl.offsetHeight;
      const baseline2 = topY + capH * 2 + lg * f;
      countEl.style.left = px(W / 2 + left);
      countEl.style.top = px(H / 2 + baseline2 - ch);

      const cols = 3;
      const gx = Math.round(g * 0.9);
      const gy = Math.round(g * 1.15);
      const navEl = stage.querySelector("nav");
      const navH = navEl ? navEl.offsetHeight : 68;
      L.cols = cols;
      L.tw = (W - 2 * g - (cols - 1) * gx) / cols;
      L.th = L.tw / 1.5;
      const capRow = 28;
      const rows = Math.ceil(tiles.length / cols);
      L.gridH = rows * (L.th + capRow) + (rows - 1) * gy;
      L.top = navH + g * 0.55;
      L.slot = tiles.map((_, i) => ({
        x: g + (i % cols) * (L.tw + gx),
        y: Math.floor(i / cols) * (L.th + capRow + gy),
      }));
      cards.forEach((c) => {
        const img = c.firstElementChild as HTMLElement;
        img.style.width = px(L.tw);
        img.style.height = px(L.th);
        c.style.width = px(L.tw);
      });
      draw(true);
    };

    let cur = 0;
    let goal = 0;
    const shade = new Float32Array(slices.length).fill(-1);

    const draw = (force?: boolean) => {
      const p = cur;
      const { W, H } = L;
      if (!W) return;

      const hd = headlineMotion(p);
      const shift = W * 0.95;
      const z = L.zHead;
      const s = L.persp / (L.persp - z);
      const setHead = (el: HTMLElement, dx: number) => {
        const x = Number(el.dataset.x) + dx / s;
        const y = Number(el.dataset.y);
        el.style.transform = `translate3d(${px(x)},${px(y)},${px(z)})`;
        el.style.opacity = hd.gone ? "0" : "1";
      };
      setHead(l1, hd.l1 * shift);
      setHead(port, hd.l1 * shift);
      setHead(l2, hd.l2 * shift);

      const bioT = seg(p, PHASE.bio[0], PHASE.bio[1]);
      foot.style.opacity = String(1 - bioT);
      foot.style.transform = `translateY(${px(bioT * 36)})`;

      const cT = seg(p, PHASE.split[0], PHASE.split[0] + 0.08);
      countEl.style.opacity = String(1 - cT);
      countEl.style.transform = `translateX(${px(-cT * 28)})`;

      const hx = helixMotion(p);
      if (hx.t <= 0 || hx.t >= 1) {
        group.style.visibility = "hidden";
      } else {
        group.style.visibility = "visible";
        const span = (L.pitch * ((n - 1) * L.dTheta)) / (Math.PI * 2);
        const reach = H / 2 + span / 2 + L.ch * 1.6;
        const rise = reach - hx.rise * 2 * reach;
        const phi = hx.spin;
        const screwY = -(L.pitch * phi) / (Math.PI * 2);
        const centre = -(span / 2) + screwY;
        group.style.transform = `translate3d(${px(-W * 0.04)},${px(rise - centre)},${px(-L.R)}) rotateZ(${HELIX.tiltZ}deg) rotateX(${HELIX.tiltX}deg)`;
        screw.style.transform = `rotateY(${((phi * 180) / Math.PI).toFixed(3)}deg) translateY(${px(screwY)})`;
        for (let k = 0; k < slices.length; k++) {
          const i = Math.floor(k / (2 * S));
          const j = Math.floor(k / 2) % S;
          const a = i * L.dTheta + (j + 0.5) * (L.dTheta / S) + phi;
          const c = k % 2 ? -Math.cos(a) : Math.cos(a);
          if (c < -0.05) continue;
          const b = 0.68 + 0.32 * Math.max(0, c);
          if (force || Math.abs(b - shade[k]) > 0.025) {
            shade[k] = b;
            slices[k].style.filter = `brightness(${b.toFixed(2)})`;
          }
        }
      }

      const scrollY = gridScrollMotion(p);
      const avail = H - L.top - L.g;
      const landY = H * 0.38;
      const endY = L.gridH <= avail ? L.top + (avail - L.gridH) / 2 : H - L.g - L.gridH;
      const baseY = landY + (endY - landY) * scrollY;

      for (let i = 0; i < cards.length; i++) {
        const el = cards[i];
        const slot = L.slot[i];
        const t = gridCardMotion(p, i);
        if (t <= 0) {
          el.style.opacity = "0";
          el.dataset.clickable = "false";
          continue;
        }
        el.dataset.clickable = t > 0.7 ? "true" : "false";
        const img = el.firstElementChild as HTMLElement;
        const cap = el.lastElementChild as HTMLElement;
        const k = 1 - t;
        const grow = 1 + 0.32 * k;
        const w = L.tw * grow;
        const h = L.th * grow;
        const row = Math.floor(i / L.cols);
        const col = i % L.cols;
        const sx = slot.x - (w - L.tw) / 2;
        const sy = baseY + slot.y;
        let fromX = sx;
        let fromY = sy;
        if (row > 0) fromY = H + h * 0.1;
        else if (col === 0) fromX = -w * 1.05;
        else if (col === L.cols - 1) fromX = W + w * 0.05;
        else fromY = -h * 1.05;
        const x = sx + (fromX - sx) * k;
        const y = sy + (fromY - sy) * k;
        img.style.width = px(w);
        img.style.height = px(h);
        el.style.width = px(w);
        el.style.opacity = String(Math.min(1, t * 3));
        el.style.transform = `translate(${px(x)},${px(y)}) perspective(${px(L.persp)}) rotateX(${(k * 14).toFixed(2)}deg)`;
        cap.style.opacity = String(seg(t, 0.75, 1));
      }
    };

    const target = () => {
      const r = root.getBoundingClientRect();
      const run = r.height - stage.offsetHeight;
      return run > 0 ? clamp01(-r.top / run) : 0;
    };

    let raf = 0;
    let last = performance.now();
    let visible = true;

    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      goal = target();
      const k = 1 - Math.exp(-dt / 95);
      cur += (goal - cur) * k;
      if (Math.abs(goal - cur) < 0.00008) cur = goal;
      draw();
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const io = new IntersectionObserver((es) => {
      visible = es[es.length - 1].isIntersecting;
      if (visible && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    });
    io.observe(root);

    const ro = new ResizeObserver(() => layout());
    ro.observe(stage);

    layout();
    cur = target();
    draw(true);
    root.setAttribute("data-ready", "true");
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [ready, greeting, name, filledRibbon.length, tiles.length]);

  const letters = (text: string, delay0: number) =>
    Array.from(text).map((c, i) => (
      <span key={i} className="hrh-ch" style={{ animationDelay: `${delay0 + i * 0.04}s` }}>
        {c === " " ? <span style={{ display: "inline-block", width: "0.14em" }} /> : c}
      </span>
    ));

  const firstWord = greeting.split(" ")[0];
  const restWords = greeting.slice(firstWord.length);

  return (
    <section
      id="top"
      ref={rootRef}
      className="hrh-root"
      style={{
        height: "calc(100svh * 4.1)",
        ["--hrh-bg" as string]: background,
        ["--hrh-fg" as string]: foreground,
      }}
      aria-label={`${greeting} ${name}`}
    >
      <style>{DESKTOP_CSS}</style>
      {/* Anchor marker near grid reveal so clicking #proyectos jumps directly to the landed showcase */}
      <div id="proyectos" className="pointer-events-none absolute top-[62%] left-0 h-px w-px" />

      <div ref={stageRef} className="hrh-stage" style={{ height: "100svh", width: "100%" }}>
        <TopNavbar
          brand={brand}
          lang={lang}
          onToggleLang={onToggleLang}
          navLabels={navLabels}
          ctaLabel={ctaLabel}
          ctaHref={ctaHref}
          background={background}
        />

        <div ref={viewRef} className="hrh-view">
          <div className="hrh-scene">
            <h1 ref={l1Ref} className="hrh-line" style={{ margin: 0 }} aria-label={`${greeting} ${name}`}>
              <span data-lead="" style={{ display: "inline-block" }}>
                {letters(firstWord + " ", 0.06)}
              </span>
              {letters(restWords.trimStart(), 0.06 + (firstWord.length + 1) * 0.04)}
            </h1>
            <div ref={portRef} className="hrh-port">
              <img
                src={portrait}
                alt={portraitAlt}
                width={640}
                height={800}
                fetchPriority="high"
                draggable={false}
              />
            </div>
            <div ref={l2Ref} className="hrh-line" aria-hidden="true">
              {letters(name, 0.24)}
            </div>
            <div ref={groupRef} className="hrh-group" aria-hidden="true" style={{ visibility: "hidden" }}>
              <div ref={screwRef} className="hrh-screw">
                {filledRibbon.flatMap((pr, i) =>
                  Array.from({ length: HELIX.slices * 2 }, (_, j) => (
                    <div
                      key={`${pr.id}-${i}-${j}`}
                      className="hrh-slice"
                      style={{ backgroundImage: `url(${JSON.stringify(pr.cover_image)})` }}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div ref={countRef} className="hrh-count">
          <span className="hrh-fade block">
            ({projects.length} {lang === "es" ? "proyectos" : "projects"})
          </span>
        </div>

        <div ref={gridRef} className="hrh-grid">
          {tiles.map((pr, i) => {
            const title = lang === "es" ? pr.title_es : pr.title_en;
            const cat = CATEGORY_LABELS[lang][pr.category];
            return (
              <button
                key={pr.id}
                type="button"
                className="hrh-card"
                data-clickable="false"
                onClick={() => onSelectProject(pr)}
                aria-label={`${title} — ${tapToInspect}`}
              >
                <div className="hrh-card-img">
                  <img
                    src={pr.cover_image}
                    alt={title}
                    width={1200}
                    height={800}
                    loading="lazy"
                    draggable={false}
                  />
                  {pr.category === "video" && (
                    <span className="absolute right-3 bottom-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0b0b0d]/85 text-[#f7f3ec]">
                      <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <div className="hrh-cap" style={{ opacity: 0 }}>
                  <span className="truncate">{title}</span>
                  <span className="shrink-0 opacity-85">
                    {cat} · {i + 1}/{tiles.length}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <div ref={footRef} className="hrh-foot">
          <p className="hrh-bio hrh-fade">{bio}</p>
          <span className="hrh-hint hrh-fade">{scrollHint} ↓</span>
        </div>
      </div>
    </section>
  );
}

export default JoheloHelixHero;
