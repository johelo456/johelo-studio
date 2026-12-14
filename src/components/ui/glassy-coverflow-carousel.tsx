"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  X,
} from "lucide-react";
import { parseVideoUrl } from "@/lib/i18n";

const glassyCarouselStyles = `
.gc-shell{
  box-sizing:border-box;position:relative;isolation:isolate;
  display:flex;flex-direction:column;justify-content:center;
  width:100%;padding:28px 0 36px;overflow:clip;
  background:var(--gc-background,#f7f3ec);color:var(--gc-foreground,#09090b);
  -webkit-font-smoothing:antialiased;
}
.gc-shell *{box-sizing:border-box}
.gc-shell button,.gc-shell a{-webkit-tap-highlight-color:transparent}
.gc-shell button{font:inherit;color:inherit;cursor:pointer}
.gc-shell button:disabled{opacity:.35;cursor:default}
.gc-stage{
  position:relative;height:clamp(285px,44vw,430px);
  display:flex;align-items:center;justify-content:center;
  perspective:1100px;transform-style:preserve-3d;
  touch-action:pan-y;user-select:none;cursor:grab;
}
.gc-stage[data-dragging]{cursor:grabbing}
.gc-floor{
  position:absolute;bottom:6px;left:50%;width:min(540px,80vw);height:28px;
  transform:translateX(-50%);
  background:radial-gradient(ellipse,rgba(9,9,11,.22),transparent 72%);
  filter:blur(10px);pointer-events:none;
}
.gc-card{
  position:absolute;width:var(--gc-card-width);margin:0;padding:6px;display:block;
  border:1px solid var(--gc-border,rgba(9,9,11,.12));border-radius:18px;
  background:var(--gc-card,#ffffff);
  box-shadow:0 18px 38px rgba(9,9,11,.18);
  backface-visibility:hidden;
  transition:transform .62s cubic-bezier(.22,1,.36,1),opacity .45s ease,border-color .25s;
  will-change:transform;cursor:pointer;text-align:left;
}
.gc-card[data-active]{
  border-color:rgba(240,78,24,.55);
  box-shadow:0 24px 52px rgba(9,9,11,.26);
}
.gc-stage[data-dragging] .gc-card{transition:none}
.gc-poster{
  display:block;position:relative;width:100%;aspect-ratio:16/10;
  overflow:hidden;border-radius:12px;background:#121216;
}
.gc-poster>img{
  width:100%;height:100%;object-fit:cover;object-position:center;
  display:block;pointer-events:none;
}
.gc-poster-shade{
  position:absolute;inset:0;background:#09090b;
  opacity:var(--gc-shade,0);transition:opacity .35s;pointer-events:none;
}
.gc-card-info{
  padding:11px 8px 6px;display:flex;align-items:center;
  justify-content:space-between;gap:10px;
}
.gc-card-info strong{display:block;font-size:14px;line-height:1.25;font-weight:700;color:#09090b}
.gc-card-info small{display:block;font-size:11px;color:#52525b;margin-top:2px}
.gc-watch{
  position:absolute;bottom:12px;left:50%;transform:translateX(-50%);
  display:inline-flex;align-items:center;gap:6px;min-height:36px;white-space:nowrap;
  border-radius:999px;padding:6px 14px;
  background:rgba(9,9,11,.86);color:#f7f3ec;border:1px solid rgba(255,255,255,.16);
  font-size:11px;font-weight:700;opacity:0;transition:opacity .2s;
}
.gc-card[data-active] .gc-watch{opacity:1}
.gc-bottom{
  position:relative;z-index:12;display:flex;align-items:center;
  flex-direction:column;gap:12px;padding:12px 16px 0;
}
.gc-active-info{text-align:center;max-width:540px}
.gc-active-info h3{margin:0;font-size:20px;font-weight:700;letter-spacing:-.02em;color:var(--gc-foreground,#09090b)}
.gc-active-info p{margin:4px 0 0;font-size:13px;line-height:1.45;color:#52525b}
.gc-dock{
  display:flex;align-items:center;gap:10px;padding:4px 6px 4px 16px;
  border:1px solid rgba(9,9,11,.12);border-radius:999px;
  background:rgba(255,255,255,.92);box-shadow:0 8px 22px rgba(9,9,11,.08);
}
.gc-position{
  display:flex;align-items:center;gap:5px;padding-right:12px;
  border-right:1px solid rgba(9,9,11,.12);font-size:11px;font-weight:700;
  font-variant-numeric:tabular-nums;color:#71717a;
}
.gc-position>span:first-child{color:#09090b}
.gc-transport{display:flex;align-items:center;gap:2px}
.gc-dock button{
  border:0;background:none;display:flex;align-items:center;justify-content:center;
  padding:0;width:40px;height:40px;border-radius:50%;color:#09090b;
  transition:background .16s;
}
.gc-dock button:hover,.gc-transport .gc-play-toggle{background:rgba(9,9,11,.08)}
.gc-hint{
  display:flex;align-items:center;gap:6px;margin:0;color:#71717a;font-size:11px;
}
.gc-dialog{
  padding:0;border:1px solid rgba(255,255,255,.12);border-radius:22px;
  width:min(820px,calc(100vw - 24px));max-height:calc(100svh - 28px);
  background:#111115;color:#f7f3ec;box-shadow:0 30px 90px rgba(0,0,0,.75);
  overflow:auto;margin:auto;
}
.gc-dialog::backdrop{background:rgba(6,6,8,.76);backdrop-filter:blur(8px)}
@media (max-width:600px){
  .gc-stage{height:270px;perspective:880px}
  .gc-card{padding:5px;border-radius:14px}
  .gc-card-info strong{font-size:13px}
}
@media (prefers-reduced-motion:reduce){
  .gc-card,.gc-poster-shade,.gc-watch{transition:none!important}
}
`;

export interface GlassyCarouselItem {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  imageSm?: string;
  accent?: string;
  description?: string;
  result?: string;
  href?: string;
  videoUrl?: string;
  videoAspect?: "16:9" | "9:16";
  quoteHref?: string;
}

export interface GlassyCarouselProps {
  items: GlassyCarouselItem[];
  initialIndex?: number;
  interval?: number;
  autoPlay?: boolean;
  label?: string;
  dragHint?: string;
  playLabel?: string;
  quoteLabel?: string;
  closeLabel?: string;
  className?: string;
  style?: CSSProperties;
}

const wrap = (value: number, length: number) => ((value % length) + length) % length;

export function GlassyCarousel({
  items,
  initialIndex = 0,
  interval = 5200,
  autoPlay = false,
  label = "Portafolio Johelo Studio",
  dragHint = "Desliza o toca la tarjeta central",
  playLabel = "Ver caso",
  quoteLabel = "Quiero algo así",
  closeLabel = "Cerrar",
  className = "",
  style,
}: GlassyCarouselProps) {
  const [index, setIndex] = useState(Number.isFinite(initialIndex) ? Math.trunc(initialIndex) : 0);
  const [playing, setPlaying] = useState(autoPlay);
  const [reduced, setReduced] = useState(false);
  const [drag, setDrag] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [stageWidth, setStageWidth] = useState(960);
  const [preview, setPreview] = useState<GlassyCarouselItem | null>(null);
  const [playVideoInModal, setPlayVideoInModal] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [hovered, setHovered] = useState(false);

  const stage = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const gesture = useRef<{ x: number; y: number; time: number; horizontal: boolean } | null>(null);
  const suppressClickUntil = useRef(0);
  const id = useId();

  const activeIndex = items.length ? wrap(index, items.length) : 0;
  const active = items[activeIndex];
  const cardWidth = Math.min(430, Math.max(236, stageWidth * 0.74));
  const step = cardWidth * 0.76;

  const running =
    playing && !reduced && !preview && !dragging && pageVisible && !hovered && items.length > 1;
  const before = Math.min(2, Math.floor((items.length - 1) / 2));
  const after = Math.min(2, Math.ceil((items.length - 1) / 2));
  const slots =
    items.length > 1
      ? Array.from({ length: before + after + 3 }, (_, pos) => index + pos - before - 1)
      : [index];

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!stage.current) return;
    const measure = () => setStageWidth(stage.current!.clientWidth || 960);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage.current);
    return () => ro.disconnect();
  }, [items.length]);

  useEffect(() => {
    const update = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => setIndex((c) => c + 1), Math.max(2800, interval));
    return () => clearTimeout(t);
  }, [running, index, interval]);

  useEffect(() => {
    if (preview && dialog.current && !dialog.current.open) {
      setPlayVideoInModal(Boolean(parseVideoUrl(preview.videoUrl)));
      dialog.current.showModal();
    }
    if (!preview && dialog.current?.open) {
      setPlayVideoInModal(false);
      dialog.current.close();
    }
  }, [preview]);

  const select = (next: number) => {
    setIndex(next);
    setDrag(0);
  };

  const open = (item: GlassyCarouselItem) => {
    if (performance.now() > suppressClickUntil.current) setPreview(item);
  };

  const pointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    gesture.current = { x: event.clientX, y: event.clientY, time: performance.now(), horizontal: false };
  };

  const pointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = gesture.current;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (!start.horizontal && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
      gesture.current = null;
      return;
    }
    if (!start.horizontal && Math.abs(dx) > 8) {
      start.horizontal = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    if (start.horizontal) setDrag(Math.max(-1.2, Math.min(1.2, dx / step)));
  };

  const pointerUp = (event: PointerEvent<HTMLDivElement>, cancel = false) => {
    const start = gesture.current;
    gesture.current = null;
    if (start?.horizontal) {
      const dx = event.clientX - start.x;
      const velocity = Math.abs(dx) / Math.max(1, performance.now() - start.time);
      if (!cancel && (Math.abs(dx) > Math.min(52, cardWidth * 0.17) || (Math.abs(dx) > 14 && velocity > 0.35))) {
        setIndex((c) => c + (dx < 0 ? 1 : -1));
      }
      suppressClickUntil.current = performance.now() + 260;
    }
    setDrag(0);
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  if (!active) return null;
  const parsedVideo = parseVideoUrl(preview?.videoUrl);

  return (
    <div
      className={`gc-shell ${className}`}
      role="region"
      aria-label={label}
      aria-roledescription="carousel"
      style={{ "--gc-card-width": `${cardWidth}px`, ...style } as CSSProperties}
      onKeyDown={(e) => {
        if (preview) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          select(index + 1);
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          select(index - 1);
        }
      }}
    >
      <style>{glassyCarouselStyles}</style>

      <div
        className="gc-stage"
        ref={stage}
        data-dragging={dragging || undefined}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={(e) => pointerUp(e)}
        onPointerCancel={(e) => pointerUp(e, true)}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className="gc-floor" aria-hidden="true" />
        {slots.map((slot) => {
          const item = items[wrap(slot, items.length)];
          const d = slot - index;
          const offset = d + drag;
          const abs = Math.abs(offset);
          const x = offset * step;
          const selected = slot === index;
          const hidden = d < -before || d > after;

          return (
            <button
              key={slot}
              type="button"
              className="gc-card"
              data-active={selected || undefined}
              tabIndex={selected ? 0 : -1}
              aria-hidden={hidden || undefined}
              onClick={() => {
                if (performance.now() < suppressClickUntil.current) return;
                if (selected) open(item);
                else select(index + d);
              }}
              style={
                {
                  transform: `translate3d(${x}px, 0, ${-Math.min(abs, 3) * 120}px) rotateY(${-Math.max(
                    -40,
                    Math.min(40, offset * 28)
                  )}deg) scale(${1 - Math.min(abs, 3) * 0.085})`,
                  opacity: hidden ? 0 : 1,
                  zIndex: 10 - Math.abs(d),
                  pointerEvents: hidden ? "none" : undefined,
                  "--gc-shade": Math.min(abs, 2) * 0.16,
                } as CSSProperties
              }
            >
              <span className="gc-poster">
                <img
                  src={item.image}
                  srcSet={item.imageSm ? `${item.imageSm} 540w, ${item.image} 1200w` : undefined}
                  sizes="(max-width: 640px) 78vw, 430px"
                  alt={item.title}
                  draggable={false}
                  loading={Math.abs(d) < 2 ? "eager" : "lazy"}
                  onError={(e) => {
                    const el = e.currentTarget;
                    if (!el.dataset.fb) {
                      el.dataset.fb = "1";
                      el.srcset = "";
                      el.src = "/media/projects/ciclico-video.webp";
                    }
                  }}
                />
                <span className="gc-poster-shade" aria-hidden="true" />
                <span className="gc-watch" aria-hidden="true">
                  {item.videoUrl ? (
                    <>
                      <Play size={12} fill="currentColor" strokeWidth={0} />
                      <span>Reproducir video</span>
                    </>
                  ) : (
                    playLabel
                  )}
                </span>
              </span>
              <span className="gc-card-info">
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.subtitle}</small>
                </span>
                <ArrowUpRight size={17} className="shrink-0 text-[#f04e18]" aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="gc-bottom">
        {active.result && (
          <div className="gc-active-info">
            <p>{active.result}</p>
          </div>
        )}

        <div className="gc-dock" role="group" aria-label="Controles de galería">
          <span className="gc-position" aria-hidden="true">
            <span>{String(activeIndex + 1).padStart(2, "0")}</span>
            <span>/</span>
            <span>{String(items.length).padStart(2, "0")}</span>
          </span>
          <div className="gc-transport">
            <button
              type="button"
              onClick={() => select(index - 1)}
              aria-label="Anterior"
              disabled={items.length < 2}
            >
              <ChevronLeft size={18} />
            </button>
            {parseVideoUrl(active.videoUrl) ? (
              <button
                type="button"
                className="gc-play-toggle"
                onClick={() => open(active)}
                aria-label={`Reproducir video de ${active.title}`}
                style={{ backgroundColor: "#f04e18", color: "#f7f3ec" }}
              >
                <Play size={14} fill="currentColor" />
              </button>
            ) : (
              <button
                type="button"
                className="gc-play-toggle"
                onClick={() => setPlaying((v) => !v)}
                aria-label={playing ? "Pausar carrusel" : "Avanzar carrusel"}
                aria-pressed={playing}
                disabled={reduced || items.length < 2}
              >
                {playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => select(index + 1)}
              aria-label="Siguiente"
              disabled={items.length < 2}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <p className="gc-hint">
          <ArrowLeft size={11} />
          <span>{dragHint}</span>
          <ArrowRight size={11} />
        </p>
      </div>

      {/* Click-to-Play Project / Video Modal */}
      <dialog
        ref={dialog}
        className="gc-dialog"
        aria-labelledby={`${id}-title`}
        onCancel={() => setPreview(null)}
        onClose={() => setPreview(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setPreview(null);
        }}
      >
        {preview && (
          <div className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="m-0 text-xs font-semibold text-[#f04e18]">{preview.subtitle}</p>
                <h3 id={`${id}-title`} className="m-0 truncate text-lg font-bold text-[#f7f3ec]">
                  {preview.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-white/10 px-3.5 text-xs font-semibold text-[#f7f3ec] hover:bg-white/18"
              >
                <X size={14} />
                {closeLabel}
              </button>
            </div>

            <div
              className={
                playVideoInModal && preview.videoAspect === "9:16"
                  ? "relative mx-auto aspect-[9/16] max-h-[62svh] w-auto overflow-hidden rounded-2xl bg-black"
                  : playVideoInModal
                  ? "relative aspect-video w-full overflow-hidden rounded-2xl bg-black"
                  : "relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-black"
              }
            >
              {playVideoInModal && parsedVideo ? (
                parsedVideo.kind === "direct" ? (
                  <video
                    src={parsedVideo.src}
                    poster={preview.image}
                    controls
                    autoPlay
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <iframe
                    src={parsedVideo.embedUrl}
                    title={preview.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                )
              ) : (
                <>
                  <img
                    src={preview.image}
                    alt={preview.title}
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
                      onClick={() => setPlayVideoInModal(true)}
                      className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/40 transition-colors hover:bg-black/50"
                    >
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#f04e18] px-6 py-3 text-sm font-bold text-[#f7f3ec] shadow-xl">
                        <Play size={16} fill="currentColor" />
                        Play
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
            {playVideoInModal && parsedVideo && parsedVideo.kind !== "direct" && (
              <div className="mt-2 flex justify-end">
                <a
                  href={parsedVideo.watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#f7f3ec]/55 no-underline hover:text-[#f04e18]"
                >
                  <span>Abrir video externo</span>
                  <ArrowUpRight size={12} />
                </a>
              </div>
            )}

            {preview.description && (
              <p className="mt-4 mb-0 text-sm leading-relaxed text-[#f7f3ec]/80">
                {preview.description}
              </p>
            )}
            {preview.result && (
              <p className="mt-2 mb-0 text-sm font-semibold text-[#16c784]">{preview.result}</p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-white/10 pt-4">
              {preview.href && (
                <a
                  href={preview.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/16 px-4 text-xs font-semibold text-[#f7f3ec] no-underline hover:bg-white/10"
                >
                  Ver sitio <ArrowUpRight size={14} />
                </a>
              )}
              <a
                href={preview.quoteHref || "/agendar"}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#f04e18] px-5 text-xs font-bold text-[#f7f3ec] no-underline hover:opacity-95"
              >
                {quoteLabel}
                <ArrowUpRight size={14} />
              </a>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

export default GlassyCarousel;
