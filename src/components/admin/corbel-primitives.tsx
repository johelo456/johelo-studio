"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, ShieldCheck } from "lucide-react";
import { JoheloLogo } from "@/components/ui/johelo-logo";

export type CorbelPalette = "mono" | "pastel" | "ocean" | "sage";
export type CorbelTheme = "light" | "dark";

export const CORBEL_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const CORBEL_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const CORBEL_CALM: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function initialsOf(name: string): string {
  const parts = (name || "JS").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "JS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function hueOf(text: string): number {
  let h = 24;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 360;
  return h;
}

/**
 * Exact Corbel CSS Token System recovered from E:\Josue\proyecto sp32 and adapted for Johelo Studio:
 * - Animated 3-orb ambient mesh backdrop
 * - 4 switchable palettes (mono, pastel, ocean, sage) x 2 themes (light, dark)
 * - Glassmorphic .cb-pane cards, floating dock, colored tactile KPI tiles, circular view-transition theme flip
 */
export const CORBEL_STYLE = `
.cb{
  --cb-bg:#e6ecef;--cb-mesh-a:#bcd9f2;--cb-mesh-b:#bfe6d6;--cb-mesh-c:#f6cfc7;
  --cb-glass:rgba(255,255,255,.52);--cb-glass-2:rgba(255,255,255,.70);--cb-glass-3:rgba(255,255,255,.90);--cb-rim:rgba(255,255,255,.84);
  --cb-float:#fbfcfd;--cb-surface:#fbfcfd;--cb-surface-2:rgba(255,255,255,.58);
  --cb-well:rgba(20,32,42,.06);--cb-line:rgba(20,32,42,.09);--cb-line-2:rgba(20,32,42,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 24px 48px -30px rgba(28,60,82,.3);
  --cb-shadow-lift:0 1px 2px rgba(20,32,42,.05),0 14px 30px -16px rgba(28,60,82,.3);
  --cb-shadow-pop:0 24px 60px -18px rgba(20,40,56,.34),0 2px 6px rgba(20,40,56,.08);
  --cb-text:#14202a;--cb-muted:#4c5a65;--cb-faint:#5f6d78;
  --cb-primary:#ff6a00;--cb-primary-2:#ff9447;--cb-primary-ink:#b84400;--cb-primary-soft:rgba(255,106,0,.13);--cb-on-primary:#0e0c0a;
  --cb-pill:#14202a;--cb-on-pill:#f3f7f8;--cb-dock:#14202a;--cb-on-dock:#f3f7f8;
  --cb-sky:#a9d2f1;--cb-mint:#a7e1ca;--cb-coral:#f6b4a3;--cb-lemon:#f1e08f;
  --cb-ocean:#1f4d6a;--cb-sat:1;
  --cb-up:#168a59;--cb-up-soft:#d5eee4;--cb-down:#b8341c;--cb-down-soft:#f8e1da;
  --cb-warn:#8c5a08;--cb-warn-soft:#f5ead2;
  color-scheme:light;color:var(--cb-text);background:var(--cb-bg);
  font-family:'Urbanist','Inter Tight',ui-sans-serif,system-ui,-apple-system,sans-serif;
  font-size:14px;font-weight:500;line-height:1.45;font-variant-numeric:tabular-nums;-webkit-font-smoothing:antialiased;
}
.cb[data-theme="dark"]{
  --cb-bg:#0c1115;--cb-mesh-a:rgba(70,140,200,.28);--cb-mesh-b:rgba(46,160,128,.22);--cb-mesh-c:rgba(255,106,0,.18);
  --cb-glass:rgba(255,255,255,.05);--cb-glass-2:rgba(255,255,255,.085);--cb-glass-3:#1d272e;--cb-rim:rgba(255,255,255,.08);
  --cb-float:#161d23;--cb-surface:#141b21;--cb-surface-2:rgba(255,255,255,.06);
  --cb-well:rgba(255,255,255,.065);--cb-line:rgba(255,255,255,.09);--cb-line-2:rgba(255,255,255,.16);
  --cb-shadow:0 1px 0 rgba(255,255,255,.05) inset,0 24px 48px -30px rgba(0,0,0,.75);
  --cb-shadow-lift:0 1px 2px rgba(0,0,0,.3),0 14px 32px -16px rgba(0,0,0,.75);
  --cb-shadow-pop:0 24px 60px -18px rgba(0,0,0,.75),0 0 0 1px rgba(255,255,255,.08);
  --cb-text:#edf2f5;--cb-muted:#a7b3bb;--cb-faint:#8a97a0;
  --cb-primary:#ff6a00;--cb-primary-2:#ff9447;--cb-primary-ink:#ff9a4d;--cb-primary-soft:rgba(255,106,0,.16);--cb-on-primary:#0e0c0a;
  --cb-pill:#edf2f5;--cb-on-pill:#0f171c;--cb-dock:rgba(16,22,28,.88);--cb-on-dock:#edf2f5;
  --cb-up:#6fd3b0;--cb-up-soft:rgba(111,211,176,.14);--cb-down:#f2937c;--cb-down-soft:rgba(242,147,124,.15);
  --cb-warn:#f0c362;--cb-warn-soft:rgba(240,195,98,.15);
  color-scheme:dark;
}
.cb[data-palette="mono"]{
  --cb-bg:#f5efe4;--cb-mesh-a:#eae1d2;--cb-mesh-b:#fbf8f2;--cb-mesh-c:#f7d9c2;
  --cb-glass:rgba(255,252,247,.68);--cb-glass-2:rgba(255,252,247,.82);--cb-glass-3:rgba(255,253,249,.96);--cb-rim:rgba(255,255,255,.92);
  --cb-float:#fdfbf7;--cb-surface:#fdfbf7;
  --cb-well:rgba(14,12,10,.06);--cb-line:rgba(14,12,10,.09);--cb-line-2:rgba(14,12,10,.17);
  --cb-shadow:0 1px 0 rgba(255,255,255,.8) inset,0 22px 44px -30px rgba(14,12,10,.22);
  --cb-text:#0e0c0a;--cb-muted:#544b43;--cb-faint:#6f6459;
  --cb-pill:#0e0c0a;--cb-on-pill:#f5efe4;--cb-dock:#0e0c0a;--cb-on-dock:#f5efe4;
  --cb-sky:#0e0c0a;--cb-mint:#ffffff;--cb-lemon:#eae1d2;--cb-coral:#fbe0cc;
  --cb-sat:0.25;
}
.cb[data-palette="mono"][data-theme="dark"]{
  --cb-bg:#0e0c0a;--cb-mesh-a:rgba(245,239,228,.05);--cb-mesh-b:rgba(255,106,0,.11);--cb-mesh-c:rgba(255,206,59,.05);
  --cb-glass:rgba(245,239,228,.045);--cb-glass-2:rgba(245,239,228,.08);--cb-glass-3:#241e19;--cb-rim:rgba(245,239,228,.09);
  --cb-float:#1c1713;--cb-surface:#1a1613;
  --cb-well:rgba(245,239,228,.065);--cb-line:rgba(245,239,228,.09);--cb-line-2:rgba(245,239,228,.17);
  --cb-shadow:0 1px 0 rgba(245,239,228,.05) inset,0 24px 48px -30px rgba(0,0,0,.85);
  --cb-text:#f5efe4;--cb-muted:#b2a89e;--cb-faint:#8f857b;
  --cb-pill:#f5efe4;--cb-on-pill:#0e0c0a;--cb-dock:rgba(22,18,15,.92);--cb-on-dock:#f5efe4;
  --cb-sky:#f5efe4;--cb-mint:#d4efe3;--cb-lemon:#f5e4b3;--cb-coral:#f8d2b6;
}
.cb[data-palette="ocean"]{
  --cb-bg:#e4ebf0;--cb-mesh-a:#b4d3ef;--cb-mesh-b:#b6e2e6;--cb-mesh-c:#cfe0f3;
  --cb-sky:#9fcbef;--cb-mint:#9fdce0;--cb-lemon:#cfe3f5;--cb-coral:#f4beb0;
  --cb-primary:#236796;--cb-primary-ink:#1a4f75;--cb-primary-soft:#d5e7f5;--cb-on-primary:#ffffff;
}
.cb[data-palette="ocean"][data-theme="dark"]{
  --cb-bg:#0a1118;--cb-mesh-a:rgba(60,130,200,.34);--cb-mesh-b:rgba(40,160,170,.24);--cb-mesh-c:rgba(90,140,210,.16);
  --cb-primary:#79b6e3;--cb-primary-ink:#a9d2f1;--cb-primary-soft:rgba(121,182,227,.16);--cb-on-primary:#0a1118;
}
.cb[data-palette="sage"]{
  --cb-bg:#e9ebe4;--cb-mesh-a:#cfe3c8;--cb-mesh-b:#e6e2c6;--cb-mesh-c:#c9e2d6;
  --cb-primary:#2f6b4f;--cb-primary-ink:#245640;--cb-primary-soft:#dcede3;--cb-on-primary:#ffffff;
  --cb-sky:#bfe0c4;--cb-mint:#a9dcc6;--cb-lemon:#ece2a8;--cb-coral:#e9c9a7;
}
.cb[data-palette="sage"][data-theme="dark"]{
  --cb-bg:#0c120f;--cb-mesh-a:rgba(80,160,110,.28);--cb-mesh-b:rgba(200,180,90,.14);--cb-mesh-c:rgba(60,150,130,.2);
  --cb-primary:#8fd1ad;--cb-primary-ink:#b9e3c8;--cb-primary-soft:rgba(143,209,173,.15);--cb-on-primary:#0c120f;
}
@layer components{
.cb *,.cb *::before,.cb *::after{box-sizing:border-box}
.cb button{cursor:pointer}
.cb :focus-visible{outline:2px solid var(--cb-text);outline-offset:2px}
.cb-muted{color:var(--cb-muted)}.cb-faint{color:var(--cb-faint)}
.cb-pane{position:relative;min-width:0;border-radius:22px;background:var(--cb-glass);box-shadow:inset 0 0 0 1px var(--cb-rim),var(--cb-shadow);backdrop-filter:blur(16px)}
.cb-float{background:var(--cb-float);color:var(--cb-text);box-shadow:var(--cb-shadow-pop),inset 0 0 0 1px var(--cb-line)}
.cb-well{background:var(--cb-well)}
.cb-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:40px;padding:0 16px;border:0;border-radius:999px;background:var(--cb-glass-2);color:var(--cb-text);box-shadow:inset 0 0 0 1px var(--cb-line-2);font-weight:600;font-size:13px;white-space:nowrap;transition:background-color .2s,color .2s}
.cb-btn:hover{background:var(--cb-glass-3)}
.cb-btn-ink{background:var(--cb-pill);color:var(--cb-on-pill);box-shadow:none}
.cb-btn-ink:hover{opacity:.92}
.cb-btn-accent{background:var(--cb-primary);color:var(--cb-on-primary);font-weight:700;box-shadow:none}
.cb-btn-accent:hover{opacity:.92}
.cb-btn-ghost{background:transparent;box-shadow:none;color:var(--cb-muted)}
.cb-btn-ghost:hover{background:var(--cb-well);color:var(--cb-text)}
.cb-btn-sm{height:34px;padding:0 13px;font-size:12.5px}
.cb-input{width:100%;height:40px;padding:0 14px;border:0;border-radius:14px;background:var(--cb-glass-2);box-shadow:inset 0 0 0 1px var(--cb-line-2);color:var(--cb-text);font:inherit;font-size:13px;transition:box-shadow .2s}
.cb-input::placeholder{color:var(--cb-faint)}
.cb-input:focus{outline:none;box-shadow:inset 0 0 0 1.5px var(--cb-text)}
.cb-textarea{width:100%;padding:10px 14px;border:0;border-radius:14px;background:var(--cb-glass-2);box-shadow:inset 0 0 0 1px var(--cb-line-2);color:var(--cb-text);font:inherit;font-size:13px;transition:box-shadow .2s}
.cb-textarea::placeholder{color:var(--cb-faint)}
.cb-textarea:focus{outline:none;box-shadow:inset 0 0 0 1.5px var(--cb-text)}
.cb select option{background:var(--cb-float);color:var(--cb-text)}
.cb-av{display:inline-grid;place-items:center;flex:none;border-radius:50%;font-weight:700;letter-spacing:.02em;
  background:hsl(var(--h) calc(56% * var(--cb-sat) + 18%) 86%);color:hsl(var(--h) calc(45% * var(--cb-sat) + 12%) 22%)}
.cb[data-theme="dark"] .cb-av{background:hsl(var(--h) calc(34% * var(--cb-sat) + 12%) 26%);color:hsl(var(--h) calc(75% * var(--cb-sat) + 15%) 88%)}
.cb-tile{
  --cb-text:#14202a;--cb-muted:rgba(20,32,42,.74);--cb-faint:rgba(20,32,42,.66);
  --cb-well:rgba(20,32,42,.08);--cb-line:rgba(20,32,42,.12);--cb-line-2:rgba(20,32,42,.20);
  color:var(--cb-text);border-radius:22px;border:0;text-align:left;
}
.cb-sky{background:var(--cb-sky)}.cb-mint{background:var(--cb-mint)}.cb-lemon{background:var(--cb-lemon)}.cb-coral{background:var(--cb-coral)}
.cb[data-palette="mono"]:not([data-theme="dark"]) .cb-sky{
  --cb-text:#f3f7f8;--cb-muted:rgba(243,247,248,.78);--cb-faint:rgba(243,247,248,.7);
  --cb-line-2:rgba(255,255,255,.24);color:#f3f7f8;
}
.cb-mesh i{position:absolute;border-radius:50%;filter:blur(64px);opacity:.95}
.cb-mesh i:nth-child(1){width:60vmax;height:60vmax;left:-18vmax;top:-22vmax;background:radial-gradient(closest-side,var(--cb-mesh-a),transparent);animation:cb-drift-a 26s ease-in-out infinite alternate}
.cb-mesh i:nth-child(2){width:68vmax;height:68vmax;right:-24vmax;bottom:-28vmax;background:radial-gradient(closest-side,var(--cb-mesh-b),transparent);animation:cb-drift-b 32s ease-in-out infinite alternate}
.cb-mesh i:nth-child(3){width:44vmax;height:44vmax;right:8vmax;top:-16vmax;background:radial-gradient(closest-side,var(--cb-mesh-c),transparent);animation:cb-drift-c 22s ease-in-out infinite alternate}
@keyframes cb-drift-a{to{transform:translate3d(8vmax,6vmax,0) scale(1.08)}}
@keyframes cb-drift-b{to{transform:translate3d(-7vmax,-5vmax,0) scale(1.1)}}
@keyframes cb-drift-c{to{transform:translate3d(-6vmax,7vmax,0) scale(.92)}}
.cb-ping::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1.5px solid currentColor;opacity:0;animation:cb-ping 2.2s cubic-bezier(.2,.6,.3,1) infinite}
@keyframes cb-ping{0%{transform:scale(.4);opacity:.9}80%,100%{transform:scale(1.5);opacity:0}}
.cb-dock-btn{position:relative;display:grid;place-items:center;width:44px;height:44px;border:0;background:transparent;color:inherit;border-radius:50%;opacity:.74;transition:opacity .2s,background-color .2s}
.cb-dock-btn:hover,.cb-dock-btn:focus-visible,.cb-dock-btn[aria-current="page"],.cb-dock-btn[aria-expanded="true"]{opacity:1;background:rgba(255,255,255,.14)}
.cb-dock-btn[aria-current="page"]::after{content:'';position:absolute;right:3px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:var(--cb-mint)}
.cb-tipr{position:absolute;left:calc(100% + 14px);top:50%;translate:0 -50%;padding:6px 10px;border-radius:10px;background:var(--cb-float);color:var(--cb-text);box-shadow:var(--cb-shadow-pop);font-size:12.5px;font-weight:600;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .18s}
.cb-dock-btn:hover .cb-tipr,.cb-dock-btn:focus-visible .cb-tipr{opacity:1}
@media (max-width:1023.98px){
  .cb-dock-btn[aria-current="page"]::after{right:auto;left:50%;top:auto;bottom:3px;margin:0 0 0 -2.5px}
  .cb-tipr{display:none}
}
@media (max-width:639.98px){
  .cb-dock-btn{width:36px;height:38px}
}
.cb-scroll{scrollbar-width:thin;scrollbar-color:var(--cb-line-2) transparent}
.cb-noscroll{scrollbar-width:none}.cb-noscroll::-webkit-scrollbar{display:none}
@media (prefers-reduced-motion:reduce){.cb-mesh i,.cb-ping::after{animation:none}}
}
::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}
`;

export function CorbelAvatar({
  initials,
  hue,
  size = 34,
}: {
  initials: string;
  hue: number;
  size?: number;
}) {
  return (
    <span
      className="cb-av"
      style={
        {
          ["--h" as string]: String(hue),
          width: size,
          height: size,
          fontSize: size <= 28 ? 11 : 12,
        } as CSSProperties
      }
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function CorbelCount({
  value,
  duration = 0.9,
}: {
  value: number;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => String(Math.round(v)));
  useEffect(() => {
    if (reduce) {
      mv.set(value);
      return;
    }
    const c = animate(mv, value, { duration, ease: [0.33, 1, 0.68, 1] });
    return () => c.stop();
  }, [value, duration, reduce, mv]);
  return <motion.span>{text}</motion.span>;
}

export function CorbelSegmented<T extends string>({
  items,
  value,
  onChange,
  label,
  counts,
}: {
  items: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  counts?: Partial<Record<T, number>>;
}) {
  const i = Math.max(0, items.findIndex((x) => x.id === value));
  return (
    <div
      role="tablist"
      aria-label={label}
      className="cb-well relative inline-grid auto-cols-fr grid-flow-col rounded-full p-[3px]"
    >
      <span
        className="pointer-events-none absolute inset-y-[3px] left-[3px]"
        style={{ width: `calc((100% - 6px) / ${items.length})` }}
        aria-hidden="true"
      >
        <motion.span
          className="block h-full rounded-full bg-[var(--cb-glass-3)] shadow-[0_2px_8px_rgba(20,40,56,.1)]"
          initial={false}
          animate={{ x: `${i * 100}%` }}
          transition={{ duration: 0.42, ease: CORBEL_EXPO }}
        />
      </span>
      {items.map((it) => {
        const on = it.id === value;
        const n = counts?.[it.id];
        return (
          <button
            key={it.id}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(it.id)}
            className={`relative z-[1] inline-flex h-8 items-center justify-center gap-1.5 border-0 bg-transparent px-3.5 text-[12.5px] font-semibold whitespace-nowrap transition-colors ${
              on ? "text-[var(--cb-text)]" : "cb-muted hover:text-[var(--cb-text)]"
            }`}
          >
            {it.label}
            {n !== undefined && (
              <span
                className={`min-w-5 rounded-full px-1.5 text-center text-[11px] leading-[18px] font-semibold ${
                  on ? "bg-[var(--cb-primary-soft)] text-[var(--cb-primary-ink)]" : "cb-well cb-faint"
                }`}
              >
                {n}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function CorbelPillTabs<T extends string>({
  items,
  value,
  onSelect,
  label,
}: {
  items: { id: T; label: string; count?: number }[];
  value: T;
  onSelect: (v: T) => void;
  label: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const l = useMotionValue(0);
  const r = useMotionValue(0);
  const t = useMotionValue(0);
  const b = useMotionValue(0);
  const op = useMotionValue(0);
  const clip = useTransform([l, r, t, b], ([a, c, d, e]) => `inset(${d}px ${c}px ${e}px ${a}px round 999px)`);
  const prev = useRef<[number, number] | null>(null);
  const reduce = useReducedMotion();

  const place = useCallback(
    (animated: boolean) => {
      const box = track.current;
      if (!box) return;
      const el = box.querySelector<HTMLElement>(`[data-tab="${value}"]`);
      if (!el || !el.offsetWidth) return;
      const W = box.scrollWidth;
      const H = box.offsetHeight;
      const L0 = el.offsetLeft;
      const R0 = W - (el.offsetLeft + el.offsetWidth);
      t.set(el.offsetTop);
      b.set(H - (el.offsetTop + el.offsetHeight));
      const p = prev.current;
      prev.current = [L0, R0];
      if (!animated || reduce || !p) {
        l.set(L0);
        r.set(R0);
        op.set(1);
        return;
      }
      animate(op, 1, { duration: 0.2 });
      const right = L0 > p[0];
      animate(l, L0, { duration: right ? 0.5 : 0.34, ease: right ? CORBEL_IN_OUT : CORBEL_CALM });
      animate(r, R0, { duration: right ? 0.34 : 0.5, ease: right ? CORBEL_CALM : CORBEL_IN_OUT });
    },
    [value, reduce, l, r, t, b, op]
  );

  useLayoutEffect(() => {
    place(true);
  }, [place]);

  useEffect(() => {
    const box = track.current;
    if (!box) return;
    const ro = new ResizeObserver(() => place(false));
    ro.observe(box);
    return () => ro.disconnect();
  }, [place]);

  const row = (copy: boolean) =>
    items.map((it) => {
      const on = it.id === value;
      const inner = (
        <>
          {it.label}
          {it.count ? (
            <span
              className={`min-w-5 rounded-full px-1.5 text-center text-[11px] leading-4 font-bold ${
                copy ? "bg-white/20" : "cb-well"
              }`}
            >
              {it.count}
            </span>
          ) : null}
        </>
      );
      const cls =
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-semibold";
      return copy ? (
        <span key={it.id} className={cls}>
          {inner}
        </span>
      ) : (
        <button
          key={it.id}
          type="button"
          data-tab={it.id}
          aria-current={on ? "page" : undefined}
          onClick={() => onSelect(it.id)}
          className={`${cls} relative z-[1] border-0 bg-transparent text-[var(--cb-text)] transition-colors ${
            on ? "" : "hover:bg-[var(--cb-well)]"
          }`}
        >
          {inner}
        </button>
      );
    });

  return (
    <nav
      aria-label={label}
      className="cb-noscroll min-w-0 max-w-full overflow-x-auto rounded-full bg-[var(--cb-glass)] shadow-[inset_0_0_0_1px_var(--cb-rim)] backdrop-blur-md"
    >
      <div ref={track} className="relative flex w-max gap-0.5 p-1">
        {row(false)}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[2] flex gap-0.5 bg-[var(--cb-pill)] p-1 text-[var(--cb-on-pill)]"
          style={{ clipPath: clip, opacity: op }}
        >
          {row(true)}
        </motion.span>
      </div>
    </nav>
  );
}

export function CorbelRiseTitle({ text }: { text: string }) {
  const words = text.split(" ");
  let n = 0;
  return (
    <h1
      aria-label={text}
      className="m-0 text-[24px] leading-[1.08] font-bold tracking-[-0.025em] whitespace-nowrap lg:text-[clamp(26px,2.2vw,34px)]"
    >
      {words.map((w, wi) => (
        <span key={`${text}-${wi}`} aria-hidden="true">
          <span className="-mb-[.08em] inline-block overflow-hidden pb-[.08em] align-top">
            {[...w].map((c, ci) => {
              const d = n++ * 0.016;
              return (
                <motion.span
                  key={ci}
                  className="inline-block"
                  initial={{ y: "110%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.65, ease: CORBEL_EXPO, delay: d }}
                >
                  {c}
                </motion.span>
              );
            })}
          </span>
          {wi < words.length - 1 ? " " : null}
        </span>
      ))}
    </h1>
  );
}

export function CorbelOdometer({ value }: { value: number }) {
  const s = String(value);
  return (
    <span className="inline-flex h-[1.3em] overflow-hidden leading-[1.3]" aria-hidden="true">
      {[...s].map((ch, i) =>
        /\d/.test(ch) ? (
          <span key={s.length - i} className="inline-block h-[1.3em] w-[.62em] overflow-hidden text-center">
            <motion.span
              className="flex flex-col"
              initial={false}
              animate={{ y: `${-Number(ch) * 1.3}em` }}
              transition={{ duration: 0.65, ease: CORBEL_EXPO }}
            >
              {"0123456789".split("").map((d) => (
                <span key={d} className="h-[1.3em]">
                  {d}
                </span>
              ))}
            </motion.span>
          </span>
        ) : (
          <span key={`s${i}`}>{ch}</span>
        )
      )}
    </span>
  );
}

export function CorbelLand({
  i = 0,
  className = "",
  children,
}: {
  i?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <motion.section
      className={className}
      initial={{ opacity: 0, y: 18, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.65, ease: CORBEL_EXPO, delay: 0.03 + i * 0.05 }}
    >
      {children}
    </motion.section>
  );
}

export function CorbelKpiTile({
  i,
  tone,
  label,
  value,
  subText,
  actionLabel,
  onClick,
}: {
  i: number;
  tone: "sky" | "mint" | "lemon" | "coral";
  label: string;
  value: number;
  subText: string;
  actionLabel: string;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      className={`cb-tile cb-${tone} grid min-w-0 cursor-pointer gap-2.5 px-5 pt-[18px] pb-4 transition-shadow hover:shadow-[var(--cb-shadow-lift)] max-sm:p-4`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: CORBEL_CALM, delay: 0.08 + i * 0.06 }}
      whileHover={{ y: -2, transition: { duration: 0.28, ease: CORBEL_CALM } }}
    >
      <span className="cb-muted text-[12.5px] font-semibold">{label}</span>
      <div className="flex items-baseline gap-2.5">
        <span className="text-[28px] leading-none font-bold tracking-[-0.03em]">
          <CorbelCount value={value} />
        </span>
        <span className="cb-faint truncate text-[12px] font-medium">{subText}</span>
      </div>
      <span className="cb-muted inline-flex w-full items-center gap-1 border-t border-dashed border-[var(--cb-line-2)] pt-2 text-[12px] font-semibold underline decoration-[var(--cb-line-2)] underline-offset-[3px]">
        {actionLabel}
      </span>
    </motion.button>
  );
}

/**
 * Exact Glassmorphic Corbel Login Gate adapted from admin-auth-gate.tsx
 */
export function CorbelAuthGate({
  onSubmit,
  loading,
  error,
}: {
  onSubmit: (password: string) => Promise<void>;
  loading: boolean;
  error: string;
}) {
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const handleForm = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!password.trim()) return;
    await onSubmit(password);
  };

  return (
    <div
      data-palette="mono"
      className="cb relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden px-4 py-10"
    >
      <style>{CORBEL_STYLE}</style>
      <div className="cb-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: CORBEL_EXPO }}
        className="w-full max-w-[410px]"
      >
        <div className="mb-4 flex items-center justify-between">
          <a
            href="/"
            className="cb-btn cb-btn-sm no-underline"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Volver al portfolio
          </a>
          <span className="cb-muted inline-flex items-center gap-1.5 text-xs font-semibold">
            <ShieldCheck size={14} className="text-[var(--cb-primary)]" aria-hidden="true" />
            Acceso privado
          </span>
        </div>

        <div className="cb-float rounded-[28px] p-6 sm:p-7">
          <div className="flex items-center gap-3.5 border-b border-[var(--cb-line)] pb-5">
            <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-[#0e0c0a] p-2 text-[#ff6a00] shadow-sm">
              <JoheloLogo className="h-7 w-auto" />
            </span>
            <div>
              <h1 className="m-0 text-[19px] leading-tight font-bold tracking-[-0.02em]">
                Johelo Studio
              </h1>
              <p className="cb-faint m-0 mt-0.5 text-xs font-medium">
                Consola privada · Clientes, Reels y Agenda
              </p>
            </div>
          </div>

          <form onSubmit={handleForm} className="mt-5 grid gap-4">
            <label className="grid gap-1.5">
              <span className="cb-muted text-xs font-semibold">Contraseña del estudio</span>
              <div className="relative">
                <input
                  id="admin-pass"
                  type={showPass ? "text" : "password"}
                  required
                  autoFocus
                  autoComplete="current-password"
                  className="cb-input h-11 pr-11"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Ocultar contraseña" : "Ver contraseña"}
                  className="cb-faint absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-transparent hover:bg-[var(--cb-well)]"
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {error && (
              <p className="m-0 rounded-xl bg-[var(--cb-down-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--cb-down)]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="cb-btn cb-btn-ink mt-1 h-12 w-full text-sm font-bold"
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />}
              {loading ? "Verificando acceso…" : "Ingresar al estudio"}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
